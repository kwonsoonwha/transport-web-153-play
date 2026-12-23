extends RefCounted

# A plate appearance spans multiple deliveries. The batting order advances
# only on a walk, strikeout or a completed fair play.
const Book = preload("res://scorebook.gd")
const Play = preload("res://field_game.gd")
const Flight = preload("res://flight.gd")
const TYPES = ["FAST","SLIDE","CURVE","CHANGE","CUT","SINK","SPLIT","SWEEP","TWO SEAM","DROP"]
const PAUSE = Rect2(1190,100,76,47)
var book = Book.new()
var field
var phase := "menu"
var away := 0
var home := 1
var length := 3
var line:=[[],[]]
var drag_id:=-1
var drag_start:=Vector2.ZERO
var drag_move:=Vector2.ZERO
var pitch_delay:=2.0
var power_setting:=1
var show_meter:=true
const SPEED_ADJ=[-7,0,4]
const TEMPO=Rect2(842,514,212,57)
const METER=Rect2(1062,514,212,57)
const BASE_KEYS=Rect2(842,586,432,62)
var in_play_bases:=[]
var scores := [0,0]
var hits := [0,0]
var lineup := [0,0]
var inning := 1
var side := 0
var bases := [null,null,null]
var balls := 0
var strikes := 0
var outs := 0
var batter := {}
var pitch_type := ""
var controls := ""
var message := ""
var clock := 0.0
var mitt_y := 0.0
var bat_x := 0.0
var ready_age:=0.0
var lane := 0
var power := false
const COMMIT_TIME:=-.15
var pending_swing:=false
var late_press:=false
var locked_window:=0.0
var pitch_id := 0
var ai_trigger := INF
var repeat_pitch := 0
var last_pitch := -1
var rng := RandomNumberGenerator.new()
var saved_field := false
var aim := Vector2.ZERO

func transition(next:String):
    pending_swing=false
    if next!="result":late_press=false
    drag_id=-1
    drag_move=Vector2.ZERO
    if next=="result":
        line[side][inning-1]=scores[side]-line[side].slice(0,inning-1).reduce(func(total,v):return total+v,0)
    phase=next
    clock=0
    print("DR ",JSON.stringify([phase,inning,side,balls,strikes,outs,scores,hits,message]))

# Deeper versions of the six broadcast swatches, in the same CLUBS order.
const FABRIC=[Color("339aff"),Color("ff3439"),Color("ffb513"),Color("19edab"),Color("ae63ff"),Color("ff55af")]
var kit:=ShaderMaterial.new()

func dress(c):
    if kit.shader==null:kit.shader=preload("res://club_kit.gdshader")
    kit.set_shader_parameter("offense",FABRIC[away if side==0 else home])
    kit.set_shader_parameter("defense",FABRIC[home if side==0 else away])
    c.material=kit
    c.attack_ink=Color.YELLOW

func open_menu(c):
    c.material=null
    c.attack_ink=Color.WHITE
    c.drill=null
    c.glove_target=0
    c.glove_offset=0
    c.slow=1
    bat_x=0
    mitt_y=0
    field=null
    c.new_round(true)
    c.challenge=false
    transition("menu")

func begin(c):
    line=[[0],[]]
    power_setting=1
    scores=[0,0]
    hits=[0,0]
    lineup=[0,0]
    bases=[null,null,null]
    inning=1
    side=0
    balls=0
    strikes=0
    outs=0
    lane=0
    pitch_id=0
    last_pitch=-1
    repeat_pitch=0
    power=false
    c.challenge=false
    ready_pitch(c)

func ready_pitch(c):
    ready_age=0.0
    # The change-of-side overlay still shows the previous play underneath.
    # Do not swap colors until the new lineup actually enters.
    dress(c)
    field=null
    if line[side].size()<inning:line[side].append(0)
    pitch_delay=2.0 if balls==0 and strikes==0 else 1.1
    in_play_bases=bases.duplicate()
    saved_field=false
    batter=book.teams[away if side==0 else home].roster[lineup[side]]
    message=""
    mitt_y=0
    if side!=0 or (balls==0 and strikes==0):bat_x=0
    c.glove_target=0
    c.stands.idle_text="PLAY BALL"
    c.prepare(0 if side==0 else pitch_id)
    transition("ready")

func deliver(c):
    var k:=pitch_id
    var location:=0.0
    ai_trigger=INF
    if side==0:
        k=rng.randi_range(0,9)
        location=rng.randfn(0,.094)
        if rng.randf() < (.13 if balls==3 else .32):
            location=rng.randf_range(.27,.345)*(-1 if rng.randf()<.5 else 1)
    else:
        location=lane*.206+rng.randfn(0,.052)
        if k==last_pitch:repeat_pitch+=1
        else:repeat_pitch=0
        last_pitch=k
    aim=Vector2(clampf(location,-.35,.35),1+rng.randf_range(-.071,.071))
    c.prepare(k,aim,0.0 if side==0 else float(SPEED_ADJ[power_setting]))
    # The catcher sets up for the requested pitch. Actual entry must still
    # pass the existing pocket ellipse at the independently sampled crossing.
    var receiving:Vector2=c.ball_at(c.caught_at)-c.MITT
    c.glove_target=clampf(receiving.x,-114,114)
    mitt_y=clampf(receiving.y,-33,33)
    if side==1:
        var skill:float=batter.contact
        var read_x:=aim.x+rng.randfn(0,.079/skill)
        var chase:=absf(read_x)<(.24 if strikes<2 else .284)
        if rng.randf() < (.82 if chase else .17) or (strikes==2 and chase):
            var uncertainty:=.092/(skill+.095*mini(repeat_pitch,4))
            var lead:=.134+rng.randfn(0,uncertainty)
            ai_trigger=clampf(c.meeting-.60*lead,.035,c.meeting-.003)
    c.playing=true
    transition("pitch")
    print("PITCH ",k," ",c.pitch_speed)

# Horizontal and vertical error already consume part of the timing budget.
# Use the very same contact ellipse for both the guide and the collision.
func timing_limit()->float:
    return .092*.79 if side==0 and power else .092

func guide_window(ball:Vector3)->float:
    var error:=miss_distance(ball,0.0)
    return timing_limit()*sqrt(maxf(0,1.0-error*error))

func miss_distance(ball:Vector3,offset:float)->float:
    var range_x:=.218*float(batter.contact)
    if side==0 and power:
        range_x*=.82
    return Vector3((ball.x-bat_x/280.0)/range_x,(ball.z-1)/.18,offset/timing_limit()).length()

func launch(c,ball:Vector3,offset:float,q:float,speed:float):
    var big:=side==0 and power
    var x:=ball.x-bat_x/280
    var angle:=clampf(-offset*12.4+x*1.25,-1.41,1.41)
    var elevation:=clampf(.275-3.75*(ball.z-1)-.53*q*q+(.19 if big else 0.0),-.45,.78)
    var v:=speed*float(batter.power)*(1.04 if big else .874)
    c.hit.velocity=Vector3(sin(angle)*cos(elevation),cos(angle)*cos(elevation),sin(elevation))*v

func live_ball(c):
    field=Play.new()
    field.start(c.hit,bases.duplicate(),outs,batter,book.teams[home if side==0 else away],side==1)
    if side==1 and inning>=length:field.winning_run=scores[0]-scores[1]+1

func finish_batter():
    lineup[side]=(lineup[side]+1)%9
    balls=0
    strikes=0
    lane=0
    power=false

func walk():
    var moving=batter
    for i in 3:
        var old=bases[i]
        bases[i]=moving
        if old==null:break
        moving=old
        if i==2:scores[side]+=1
    message="WALK"
    finish_batter()

func call_pitch(c):
    var p:Vector3=c.pitch.sample(c.meeting)
    var swung:bool=c.swinging!=INF
    if swung or (absf(p.x)<=.252 and p.z>=.52 and p.z<=1.14):
        strikes+=1
        message="SWING AND MISS" if swung else "CALLED STRIKE"
        if strikes==3:
            outs+=1
            message="STRIKEOUT"
            finish_batter()
    else:
        balls+=1
        message="BALL"
        if balls==4:walk()
    c.playing=false
    transition("result")

func settle_field():
    saved_field=true
    message=field.result
    if field.foul:
        strikes=mini(strikes+1,2)
    else:
        scores[side]+=field.runs
        outs+=field.outs
        bases=field.bases.duplicate()
        if field.is_hit:hits[side]+=1
        finish_batter()
    transition("result")

func after_result(c):
    if inning>=length and scores[1]>scores[0] and (side==1 or outs>=3):
        transition("over")
    elif outs<3:
        ready_pitch(c)
    elif side==1 and inning>=length and scores[0]!=scores[1]:
        transition("over")
    else:
        bases=[null,null,null]
        outs=0
        balls=0
        strikes=0
        side=1-side
        if side==0:inning+=1
        line[side].append(0)
        batter=book.teams[away if side==0 else home].roster[lineup[side]]
        message=("EXTRA INNINGS" if inning>length else "CHANGE SIDES")+"    /    "+("YOUR AT BAT" if side==0 else "YOU PITCH")
        transition("change")

func advance(c,d:float):
    if c.paused:return
    if phase in ["pitch","field"]:
        var frame:=Engine.get_frames_drawn()
        if frame!=c.last_render:
            c.last_render=frame
            c.rate_clock=0
        var frame_budget:=.10 if phase=="field" else .041
        if OS.has_feature("web") and c.tracking_pitch() and c.pitch_display.supported():
            frame_budget=c.pitch_display.step_limit(c.time,c.meeting,locked_window)/120.0
        elif phase=="pitch" and side==0 and c.swinging==INF and c.time>=c.meeting-.16 and c.time<c.meeting:
            frame_budget=2.0/120.0
        if c.rate_clock>=frame_budget-0.000001 and DisplayServer.get_name()!="headless":return
        c.rate_clock+=d
    clock+=d
    if phase=="ready" or phase=="pitch":ready_age+=d
    if phase=="pitch":
        for i in 2:
            if side==1 and c.swinging==INF and c.time>=ai_trigger:c.fire()
            var dt:float=d*.5*c.pace()
            if side==0 and c.time<COMMIT_TIME:bat_x=move_toward(bat_x,lane*34.0,dt*285)
            var previous:float=c.time
            c.step(dt)
            if side==0 and previous<COMMIT_TIME and c.time>=COMMIT_TIME:
                locked_window=guide_window(c.pitch.sample(c.meeting))
            if side==0 and pending_swing and c.time>=0:
                # Only the first step crossing release can consume the input.
                # Never shift the swing into the optimal contact window.
                pending_swing=false
                c.fire()
            if c.contact:
                field.step(c.time-maxf(previous,c.meeting))
                if c.time>=c.meeting+.31:
                    c.playing=false
                    transition("field")
                    break
            elif c.time>=c.caught_at+1.02:
                call_pitch(c)
                break
    elif phase=="field":
        if side==1:
            var keys:=Vector2(int(Input.is_key_pressed(KEY_D))-int(Input.is_key_pressed(KEY_A)),int(Input.is_key_pressed(KEY_W))-int(Input.is_key_pressed(KEY_S)))
            field.steer=drag_move if drag_id>=0 else keys.normalized()
        field.step(d)
        if field.done:settle_field()
    else:
        if saved_field and phase in ["result","change"]:field.exit_clock+=d
        c.stands.advance(d,false)
        c.fingers.rest_time+=d
        if phase=="ready":
            c.glove_offset=move_toward(c.glove_offset,0,d*225)
            bat_x=move_toward(bat_x,lane*34.0 if side==0 else 0.0,d*250)
            if side==0 and clock>=pitch_delay:deliver(c)
        elif phase=="result" and clock>=(1.40 if saved_field or (balls==0 and strikes==0) else .87):after_result(c)
        elif phase=="change" and clock>=1.85:ready_pitch(c)
    c.queue_redraw()

func input(c,e,tap:bool)->bool:
    var key:int=e.keycode if e is InputEventKey and e.pressed and not e.echo else 0
    if phase=="field" and side==1 and drag_id>=0:
        if (e is InputEventScreenTouch and e.index==drag_id and not e.pressed) or (e is InputEventMouseButton and not e.pressed):
            drag_id=-1
            drag_move=Vector2.ZERO
            return true
        if (e is InputEventScreenDrag and e.index==drag_id) or (e is InputEventMouseMotion and e.button_mask&1):
            var shift:Vector2=(e.position-drag_start)*Vector2(1,-1)
            drag_move=shift.normalized() if shift.length()>10 else Vector2.ZERO
            return true
    if not key and not tap:return phase!="training"
    var pos:Vector2=e.position if tap else Vector2(-1,-1)
    if phase=="training":
        if key==KEY_ESCAPE or (tap and not c.drill and Rect2(12,180,205,45).has_point(pos)):
            open_menu(c)
            return true
        return false
    c.ambience.unlock()
    c.queue_redraw()
    var action:=key in [KEY_ENTER,KEY_SPACE,KEY_Z,KEY_KP_ENTER]
    if key==KEY_M:c.volume(c.remembered if c.level==0 else 0.0)
    if key in [KEY_MINUS,KEY_KP_SUBTRACT]:c.volume(c.level-.1)
    if key in [KEY_EQUAL,KEY_PLUS,KEY_KP_ADD]:c.volume(c.level+.1)
    if phase=="menu":
        if key==KEY_LEFT:away=posmod(away-1,6)
        if key==KEY_RIGHT:away=(away+1)%6
        var options:=[1,3,9]
        if key in [KEY_UP,KEY_DOWN]:length=options[posmod(options.find(length)+(1 if key==KEY_DOWN else -1),3)]
        for i in 6:
            if Rect2(60+196*i,192,180,130).has_point(pos):away=i
        for i in 3:
            if Rect2(60+116*i,500,106,72).has_point(pos):length=options[i]
        if home==away:home=(away+1)%6
        if key==KEY_C or Rect2(725,344,495,86).has_point(pos):
            home=(home+1)%6
            if home==away:home=(home+1)%6
        if key==KEY_T or Rect2(994,500,226,72).has_point(pos):
            c.stands.idle_text="BULLPEN"
            c.new_round(true)
            transition("training")
        elif action or Rect2(450,500,522,72).has_point(pos):begin(c)
        return true
    if phase=="over":
        if (action or tap or key==KEY_ESCAPE) and clock>.3:open_menu(c)
        return true
    if key in [KEY_ESCAPE,KEY_P] or PAUSE.has_point(pos):
        drag_id=-1
        c.toggle_pause()
        return true
    if c.paused:
        if Rect2(485,443,310,56).has_point(pos):
            c.volume(c.remembered if c.level==0 else 0.0)
            return true
        if key==KEY_Q or Rect2(645,360,259,70).has_point(pos):open_menu(c)
        elif action or tap:c.toggle_pause()
        return true
    action=action or tap
    if phase=="ready" or (phase=="pitch" and side==0 and c.time<COMMIT_TIME):
        if side==1 and (key==KEY_Q or TEMPO.has_point(pos)):
            power_setting=(power_setting+1)%3
            return true
        if side==0 and (key==KEY_G or METER.has_point(pos)):
            show_meter=not show_meter
            return true
        var choice:=-1
        if Rect2(842,586,432,62).has_point(pos):choice=floori((pos.x-842)/108)
        if key==KEY_LEFT or key==KEY_A:choice=0
        if key==KEY_RIGHT or key==KEY_D:choice=2
        if key in [KEY_DOWN,KEY_S]:choice=1
        if key in [KEY_UP,KEY_C,KEY_X]:choice=3
        if choice==3:
            if side==0:power=not power
            else:pitch_id=(pitch_id+1)%10
        elif choice>=0:lane=choice-1
        elif action and side==1:deliver(c)
    elif phase=="pitch" and action and side==0 and c.swinging==INF:
        if c.time<0:
            pending_swing=true
        elif c.time<c.meeting:
            c.fire()
        elif c.time<c.caught_at:
            late_press=true
    elif phase=="field" and field.homer:return true
    elif phase=="field" and side==0:
        if key in [KEY_W,KEY_UP] or Rect2(842,586,212,62).has_point(pos):field.command_run(true)
        elif key in [KEY_S,KEY_DOWN] or Rect2(1062,586,212,62).has_point(pos):field.command_run(false)
    elif phase=="field" and side==1:
        if tap and not BASE_KEYS.has_point(pos) and drag_id<0:
            drag_id=e.index if e is InputEventScreenTouch else 0
            drag_start=pos
            drag_move=Vector2.ZERO
        var base:=[KEY_RIGHT,KEY_UP,KEY_LEFT,KEY_DOWN].find(key)+1
        if Rect2(842,586,432,62).has_point(pos):base=1+floori((pos.x-842)/108)
        if base:field.choose(base)
    elif action and phase=="result" and clock>=.55:after_result(c)
    elif action and phase=="change" and clock>=.75:ready_pitch(c)
    return true

func buttons(c,texts:Array,selected:int):
    for i in 4:
        var x:=842+108*i
        c.draw_rect(Rect2(x,586,104,62),Color("ffcc5d") if selected==i else Color("122e48f5"))
        book.centered(c,x,624,104,texts[i],18,c.BLUE if selected==i else Color.WHITE)

func render(c):
    if phase=="menu":
        book.menu(c,self)
        return
    if phase=="over":
        book.final(c,self)
        return
    if phase=="field" or saved_field:field.draw(c)
    elif phase!="change":
        book.diamond(c,self)
        c.draw_plate()
    if phase=="change":
        pitch_type="NEXT HALF"
        controls="NEXT HALF   /   "+("GET READY TO HIT" if side==0 else "TAKE THE MOUND")
        book.lines(c,self)
    elif phase=="result":
        pitch_type=("EXIT    %d km/h" % c.exit_speed) if saved_field else ("%s    %d km/h" % [TYPES[c.kind],c.pitch_speed])
        if inning>=length and ((side==1 and scores[1]>scores[0]) or (outs==3 and scores[0]!=scores[1] and (side==1 or scores[1]>scores[0]))):
            controls="GAME OVER"
        else:
            controls="THREE OUTS" if outs==3 else ("NEXT BATTER" if balls==0 and strikes==0 else "NEXT PITCH")
        if late_press and not saved_field and side==0:
            controls="AFTER THE PLATE   /   NO SWING     /     "+controls
    elif phase=="field":
        pitch_type="EXIT    %d km/h" % c.exit_speed
        message="BALL IN PLAY"
        if field.tag_started>=0:
            message="TAG UP"
            if field.towards>0:message+="   /   "+["","1B","2B","3B","HOME"][field.towards]
        if field.homer:
            # No live throw once the ball has cleared the wall. Keep the
            # actual run around the bases visible, counting only arrivals.
            message=["","SOLO HOME RUN","TWO-RUN HOMER","THREE-RUN HOMER","GRAND SLAM"][field.race.size()]
            controls="%s     /     HOME PLATE     %d OF %d" % [book.teams[away if side==0 else home].code,field.runs,field.race.size()]
        elif side==1:
            controls="WASD / DRAG   MOVE FIELDER      ARROWS / BASE   THROW"
            buttons(c,["1B","2B","3B","HOME"],field.selected-1)
            if drag_id>=0:
                c.draw_circle(drag_start,41,Color("07162799"))
                c.draw_circle(drag_start+drag_move*31,16,Color("64ffdddc"))
        else:
            controls="W   SEND RUNNERS     /     S   HOLD AT NEXT BASE"
            for i in 2:
                var x:=842+220*i
                var selected:bool=field.run_order==[1,-1][i]
                c.draw_rect(Rect2(x,586,212,62),book.GREEN if selected else c.BLUE)
                book.centered(c,x,625,212,["W    ADVANCE","S    HOLD"][i],22,c.BLUE if selected else Color.WHITE)
    elif phase=="ready":
        pitch_type="DUE UP  /  %d OF 9" % (lineup[side]+1) if side==0 else "%s    %d km/h" % [TYPES[pitch_id],Flight.SPEED[pitch_id]+SPEED_ADJ[power_setting]]
        message=("POWER" if power else "NORMAL") if side==0 else "SET LOCATION"
        controls="CPU PITCHING     A S D   STANCE     X   POWER     SPACE / TAP   SWING" if side==0 else "A S D   AIM     C   TYPE     Q   SPEED     SPACE / TAP   PITCH"
        if side==1:
            buttons(c,["LEFT","MID","RIGHT","TYPE"],lane+1)
            c.draw_rect(TEMPO,c.BLUE)
            book.centered(c,842,551,212,["Q    SLOW","Q    NORMAL","Q    FAST"][power_setting],20,c.GOLD)
    else:
        pitch_type="%s    %d km/h" % [TYPES[c.kind],c.pitch_speed]
        message="WINDUP" if c.time<0 else ("IN PLAY" if c.contact else "SWING" if side==0 and c.time<c.meeting and c.swinging==INF else "LIVE")
        if c.time>=c.caught_at and not c.contact:
            if c.swinging==INF:message="TAKEN"
            else:
                var timing:float=(c.meeting-c.swinging)/.6-.134
                message="EARLY" if timing>.075 else "LATE" if timing<-.075 else "OFF CENTER"
        controls="CPU BATTING"
        if side==0:
            var window:=guide_window(c.pitch.sample(c.meeting))
            var waiting:bool=c.time<COMMIT_TIME
            if late_press:
                message="TOO LATE"
                controls="BALL PASSED THE PLATE   /   NO SWING"
            elif pending_swing:
                message="COMMITTED"
                controls="EARLY SWING   /   BAT STARTS AT RELEASE"
            elif c.time>=c.meeting:
                controls="AT THE PLATE"
            elif c.swinging!=INF:
                message="SWINGING"
                controls="SWING IN PROGRESS"
            elif waiting:
                controls="WINDUP   /   SET YOUR STANCE AND WAIT FOR RELEASE"
            elif c.time<0:
                controls="RELEASE COMING   /   TAP NOW TO SWING EARLY"
            elif not show_meter:
                controls="SPACE / TAP   SWING     /     LET A BALL GO BY"
            elif window<=0:
                message="OUT OF REACH"
                controls="OUT OF BAT RANGE   /   NO CONTACT WINDOW"
            else:
                controls="SPACE   /   TAP TO SWING IN THE GREEN"
            if show_meter and c.time<c.meeting and not waiting:
                var width:=510.0
                var start:float=1-(.134+window)*.60/c.meeting
                var bar:=Rect2(385,630,width,16)
                c.draw_rect(bar,Color("19324e"))
                if window>0:
                    c.draw_rect(Rect2(385+width*start,630,width*window*1.2/c.meeting,16),Color("51eab4"))
                elif c.time>=0:
                    c.draw_rect(bar,Color("ee9957"),false,2)
                var committed:bool=pending_swing or c.swinging!=INF
                var mark:float=c.swinging if c.swinging!=INF else c.time
                c.draw_rect(Rect2(381+maxf(0,mark/c.meeting)*width,625,8,26),c.GOLD if committed else Color.WHITE)
    if side==0 and (phase=="ready" or (phase=="pitch" and c.time<COMMIT_TIME)):
        buttons(c,["LEFT","MID","RIGHT","POWER"],lane+1)
        c.draw_rect(METER,c.BLUE)
        book.centered(c,1062,551,212,"G    GUIDE "+("ON" if show_meter else "OFF"),18,c.GOLD)
    book.hud(c,self)
    c.draw_rect(PAUSE,c.BLUE)
    book.centered(c,1190,132,76,"II",23,c.GOLD)
    if c.paused:
        c.draw_rect(Rect2(0,0,1280,720),Color("031329cc"))
        book.centered(c,0,318,1280,"PAUSED",46,Color.WHITE)
        book.centered(c,485,478,310,"M    SOUND   %d%%" % roundi(c.level*100),22,Color.WHITE)
        for i in 2:
            c.draw_rect(Rect2(376+269*i,360,259,70),c.BLUE)
            book.centered(c,376+269*i,403,259,["P   RESUME","Q   QUIT GAME"][i],21,c.GOLD)
