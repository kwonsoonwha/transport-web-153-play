extends Node2D
const Fans = preload("res://stands.gd")
const ParkSound = preload("res://park_audio.gd")
var stands := Fans.new()
var ambience := ParkSound.new()
var level := .72
var remembered := .72

const Flight = preload("res://flight.gd")
const Delivery = preload("res://delivery.gd")
const Barrel = preload("res://barrel.gd")
var fingers=preload("res://bat_hands.gd").new()
var wind
var inspect_hands:=false
var sweep: Barrel
var batter_ready
var motion: Delivery
const W := .86
const ARM := Delivery.MOUND+(Delivery.RELEASE-Delivery.PIVOT)*Delivery.SCALE
const MITT := Vector2(640,372)
const GLOVE_SCALE := 2.24
const CLOSE_TIME := .108
const OPEN := Vector2(168,82)
const CLOSED := Vector2(153.5,94)
const POCKET_RADII := Vector2(26,28)
const SHIFT_SPEED := 225.0
const Receive = preload("res://receive.gd")
var receive: Receive
var unwind
var grip
var settle
var entry_offset := Vector2.ZERO
const BAT := Vector2(430,570)
const BLUE := Color("112337")
const GOLD := Color("ffce55")
var pitch := Flight.new()
var hit := Flight.new()
var strips := {}
var time := -W
var swinging := INF
var meeting := 0.0
var caught_at := 0.0
var contact := false
var playing := false
var paused := false
var kind := 0
var result := ""
var secured := false
var glove_offset := 0.0
var glove_target := 0.0
var loose := Flight.new()
var slow := 1.0
var rate_clock := 0.0
const Drill = preload("res://field_practice.gd")
var drill:Drill
var league = preload("res://league.gd").new()
var strike_pos := Vector2.ZERO
# A zero blue vertex channel identifies offense to the kit shader.
# Training runs without a material and leaves all channels unmodified.
var attack_ink:=Color.WHITE

var pitch_display:=preload("res://pitch_display.gd").new()

func _exit_tree():
    pitch_display.clear()

func tracking_pitch()->bool:
    return league.phase=="pitch" and league.side==0 and not paused and time<meeting and swinging==INF

func after_draw():
    if tracking_pitch():pitch_display.submitted()

func _ready():
    if OS.has_feature("web"):
        pitch_display.attach()
        RenderingServer.frame_post_draw.connect(after_draw)
    add_child(stands)
    add_child(ambience)
    # Clear only isolated painted balls on a private copy, never edit a source atlas.
    for asset in ["pitch","catch","contact","miss"]:
        var source: Texture2D = load("res://art/"+asset+".png")
        var img := source.get_image()
        if img.is_compressed():
            img.decompress()
        if asset == "pitch":
            img.fill_rect(Rect2i(8*256+53,21,19,16),Color.TRANSPARENT)
            img.fill_rect(Rect2i(9*256+180,42,25,28),Color.TRANSPARENT)
        if asset == "catch":
            # The open mitt has a painted ball. Sample adjacent leather on
            # the working copy, preserving the seated ball in the closed cel.
            var leather := img.get_region(Rect2i(6*256+159,74,7,4))
            img.blit_rect(leather,Rect2i(0,0,7,4),Vector2i(6*256+167,79))
            img.fill_rect(Rect2i(7*256+201,47,23,22),Color.TRANSPARENT)
            receive = Receive.new(img.get_region(Rect2i(6*256,0,256,256)),img.get_region(Rect2i(7*256,0,256,256)))
        strips[asset] = ImageTexture.create_from_image(img)
    settle = preload("res://settle.gd").new(strips["pitch"].get_image())
    grip = preload("res://release_grip.gd").new(strips["pitch"].get_image())
    unwind = preload("res://unwind.gd").new(strips["contact"].get_image(),strips["miss"].get_image())
    batter_ready=preload("res://batter_ready.gd").new(strips["contact"].get_image())
    sweep = Barrel.new(strips["contact"].get_image())
    motion = Delivery.new(strips["pitch"].get_image(),strips["contact"].get_image())
    wind=preload("res://wind_glove.gd").new(strips["pitch"].get_image())
    prepare(0)

const MODE_BUTTON:=Rect2(12,122,205,49)
const GOAL:=5
var challenge:=true
var results:Array[int]=[]
var pitch_speed:=151
var exit_speed:=0

func new_round(enabled:bool):
    challenge=enabled
    results.clear()
    prepare(0)

func next_pitch():
    if time!=-W and challenge and results.size()==10:new_round(true)
    prepare(results.size() if challenge and time!=-W else kind)
    playing=true

func cycle_pitch():
    if playing:return
    var next:=(kind+1)%10
    challenge=false
    results.clear()
    prepare(next)

func draw_round():
    draw_rect(MODE_BUTTON,BLUE)
    label(26,154,"T   PRACTICE" if challenge else "T   CHALLENGE",20,GOLD)
    if not challenge:return
    var count:=0
    var best:=0
    var sum:=0
    for i in 10:
        var tint:=Color("436278")
        if i<results.size():
            var v:=results[i]
            tint=Color("5fe5c2") if v>0 else Color("f17969")
            if v>0:count+=1
            best=maxi(best,v)
            sum+=v
        elif i==results.size():tint=GOLD
        draw_rect(Rect2(1072+18*i,226,13,7),tint)
    draw_rect(Rect2(1056,164,215,56),BLUE)
    label(1072,187,"CONTACT   %d / %d" % [count,GOAL],18,Color.WHITE)
    label(1072,210,"POINTS   %04d" % sum,18,GOLD)
    if results.size()==10:
        draw_rect(Rect2(404,190,472,224),Color("0c2033fa"))
        draw_rect(Rect2(404,190,472,5),GOLD)
        label(440,242,"GOAL CLEARED" if count>=GOAL else "ROUND OVER",36,GOLD)
        label(440,290,"%d / 10 CONTACTS     %d PTS" % [count,sum],24,Color.WHITE)
        label(440,331,"TOP EXIT SPEED    %d km/h" % best,22,Color("68e5c3"))
        label(440,382,"SPACE   /   TAP TO RETRY",22,GOLD)

func prompt()->String:
    if not playing:
        if challenge and results.size()==10:return "RETRY"
        return "NEXT" if challenge and not results.is_empty() else "START"
    if time<0:return "WAIT"
    if swinging!=INF or time>=meeting:return "FOLLOW"
    return "SWING"

func prepare(index: int, target:=Vector2(0,1), boost:=0.0):
    exit_speed=0
    kind = index
    pitch_speed=Flight.SPEED[kind]+roundi(boost)
    stands.reset_pitch(pitch_speed)
    ambience.reset_pitch()
    ambience.pause_audio(false)
    pitch.aim(kind,target,Vector3(-.37,16.78,1.88),boost)
    meeting = pitch.duration
    # The ball traverses the additional depth between plate and pocket.
    var a := meeting
    var b := meeting+.06
    for i in 24:
        var mid := (a+b)*.5
        if pitch.sample(mid).y > -.59: a = mid
        else: b = mid
    caught_at = b
    time = -W
    playing = false
    swinging = INF
    contact = false
    paused = false
    rate_clock = 0.0
    secured = false
    entry_offset = Vector2.ZERO
    result = ""
    queue_redraw()

func project(p:Vector3) -> Vector2:
    var depth := p.y
    var k := 1.0/(1.0+.076*depth)
    return Vector2(640+p.x*280*k, 532-(210*p.z+28*depth)*k)

func pocket() -> Vector2:
    return MITT + Vector2(glove_offset,league.mitt_y)

func glove_transform(age:float) -> Transform2D:
    return Receive.motion(age,CLOSE_TIME)

func seated_ball(age:float) -> Vector2:
    var hand := glove_transform(age)
    var shift := Vector2(-GLOVE_SCALE,GLOVE_SCALE)*(hand.origin-OPEN)
    var inset := entry_offset.rotated(-hand.get_rotation())*(1.0-smoothstep(0,.064,age))
    return pocket()+shift+inset

func draw_receive(age:float):
    var mirror := Vector2(-GLOVE_SCALE,GLOVE_SCALE)
    var camera := Transform2D(0,mirror,0,pocket()-mirror*OPEN)
    var hand := glove_transform(age if secured else minf(0,age))
    # Clear the fixed knee on the backhand side. Finish before the
    # pocket rises to meet the pitch, leaving the catch plane unchanged.
    hand.origin.y-=10.0*smoothstep(0,70,glove_offset)*(1.0-smoothstep(-.76,-.34,age))
    receive.render(self,camera,hand,age,secured,seated_ball(age) if secured else Vector2.ZERO,-glove_offset/GLOVE_SCALE)

func ball_at(t:float) -> Vector2:
    if t<=0: return ARM
    if contact and t>meeting:
        return project(hit.pos)
    var pos := pitch.sample(t)
    var release_bias := ARM-project(pitch.path[0])
    var point := project(pos)+release_bias*clampf(pos.y/16.78,0,1)
    # Continue in the catcher camera behind the plate. No glove position enters projection.
    return point+Vector2(0,maxf(0,-pos.y)*61.0)

func fire():
    if not playing:
        next_pitch()
    elif time>=0 and time<meeting and swinging==INF:
        swinging=time

func step(d:float):
    var previous_glove := glove_offset
    glove_offset=move_toward(glove_offset,glove_target,d*SHIFT_SPEED)
    var old := time
    time += d
    stands.advance(d,time>=0)
    if old<meeting and time>=meeting:
        var offset := (meeting-swinging)/.60-.134
        var ball := pitch.sample(meeting)
        strike_pos = project(ball)
        # Centre-line power swing. A glancing impact has a shorter exit trajectory.
        var q := Vector3(ball.x/.245,(ball.z-1)/.205,offset/.092).length()
        if league.phase=="pitch":
            q=league.miss_distance(ball,offset)
        if swinging!=INF and q<1:
            contact = true
            var speed: float = (1.27*33.4+.207*pitch_speed/3.6)*(.36+.64*pow(1-q*q,.82))
            var angle := clampf(-offset*9.6,-1.38,1.38)
            hit.pos = ball
            hit.velocity = Vector3(sin(angle)*cos(.44),cos(angle)*cos(.44),sin(.44))*speed
            if league.phase=="pitch":
                league.launch(self,ball,offset,q,speed)
                speed=hit.velocity.length()
            hit.top = 173
            hit.side = 0
            exit_speed=roundi(speed*3.6)
            result = "CONTACT"
            var power := clampf(speed/52.0,0,1)
            if league.phase=="pitch":league.live_ball(self)
            stands.react(true,power,roundi(hit.velocity.length()*3.6))
            ambience.impact(true,power,false)
    if contact:
        hit.advance(time-maxf(old,meeting))
    elif old < caught_at and time>=caught_at:
        # Sample both objects at the crossing, even if the step overshoots.
        var cross_x := move_toward(previous_glove,glove_target,(caught_at-old)*SHIFT_SPEED)
        var gap := ball_at(caught_at)-(MITT+Vector2(cross_x,league.mitt_y))
        secured = (gap/POCKET_RADII).length_squared() <= 1.0
        if secured:
            entry_offset = gap
            stands.react(false,.77 if swinging!=INF else .24,0)
            ambience.impact(false,0,swinging!=INF)
        result = "SWING & MISS" if swinging!=INF else "CALLED STRIKE"
        if not secured:
            loose.pos = pitch.sample(caught_at)
            loose.velocity = (loose.pos-pitch.sample(caught_at-Flight.DT))/Flight.DT
            loose.top = pitch.top
            loose.side = pitch.side
    if not contact and not secured and time>=caught_at and loose.pos.y>-5:
        loose.advance(time-maxf(old,caught_at))
    if playing and time>=caught_at+1.15:
        playing=false
        if challenge and results.size()<10:results.append(exit_speed)
    queue_redraw()

func _physics_process(d:float):
    if OS.has_feature("web"):
        if tracking_pitch():
            var due:=pitch_display.ticks(pitch_display.behind())
            for i in due:
                if not tracking_pitch():break
                league.advance(self,d)
            return
        else:
            pitch_display.deferred_ticks=0
            pitch_display.clear()
    if league.phase!="training":
        league.advance(self,d)
        return
    if drill:
        if not drill.paused:
            stands.advance(d,false)
            if drill.running:
                var rendered:=Engine.get_frames_drawn()
                if rendered!=last_render:
                    last_render=rendered
                    rate_clock=0
                if rate_clock>=.033 and DisplayServer.get_name()!="headless":return
                rate_clock+=d
                drill.advance(d*slow)
            else:drill.aim=move_toward(drill.aim,drill.target,d*5.5)
            queue_redraw()
        return
    if not playing and not paused:
        if time==-W:
            fingers.rest_time+=d
            queue_redraw()
        stands.advance(d,time>=0)
    if not playing and not paused and glove_offset != glove_target:
        glove_offset = move_toward(glove_offset,glove_target,d*SHIFT_SPEED)
        queue_redraw()
    if playing and not paused:
        # Limit visual jumps at a low render rate without skipping the handoff.
        var render_frame := Engine.get_frames_drawn()
        if render_frame != last_render:
            last_render = render_frame
            rate_clock = 0.0
        if rate_clock >= .033 and DisplayServer.get_name()!="headless": return
        rate_clock += d
        for i in 2:
            step(d*.5*slow*pace())

var last_render := -1
func pace() -> float:
    if time < 0 or contact: return 1.0
    if time >= meeting and time < caught_at: return .14
    return .6 if time < meeting else 1.0

func inspect_frame(amount: float):
    if not playing:
        next_pitch()
    paused = true
    ambience.pause_audio(true)

    var until := time + amount
    while playing and time < until-.000001:
        step(minf(Flight.DT,until-time))
    queue_redraw()

func volume(amount:float):
    level=clampf(amount,0,1)
    if level>.001:remembered=level
    ambience.set_level(level)
    queue_redraw()

# Absolute touch targets and relative keyboard steps share the same
# velocity-limited catcher. The pitch path never depends on this input.
const MITT_PICKER := Rect2(12,52,336,60)
const PAUSE_BUTTON := Rect2(356,52,148,60)

func choose_mitt(side:int):
    if playing or paused:return
    if time!=-W:
        if challenge and results.size()==10:new_round(true)
        prepare(results.size() if challenge else kind)
    glove_target=70.0*clampi(side,-1,1)
    queue_redraw()

func toggle_pause():
    paused=not paused
    ambience.pause_audio(paused)
    queue_redraw()

func draw_controls():
    var locked:=playing or paused
    var titles:=["LEFT","MID","RIGHT"]
    for i in 3:
        var pos:=MITT_PICKER.position+Vector2(i*112,0)
        var selected:=glove_target==(i-1)*70
        var tint:=Color("226055") if selected else BLUE
        draw_rect(Rect2(pos,Vector2(109,60)),tint)
        label(pos.x+15,pos.y+38,titles[i],21,GOLD if selected else Color("91a6b5") if locked else Color.WHITE)
        if selected:draw_rect(Rect2(pos+Vector2(0,56),Vector2(109,4)),GOLD)
    draw_rect(PAUSE_BUTTON,BLUE)
    label(370,90,"P   PLAY" if paused else "P   PAUSE",20,GOLD if paused else Color.WHITE)

func _input(event):
    var tap:bool=(event is InputEventMouseButton and event.device!=-1 and event.pressed and event.button_index==1) or (event is InputEventScreenTouch and event.pressed)
    if league.input(self,event,tap):return
    var toggle:bool=event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_G
    if drill:
        var key:=drill.controls(event)
        if key==KEY_G:
            drill=null
            ambience.pause_audio(paused)
        elif key==KEY_S:slow=1.0 if slow<1 else .25
        queue_redraw()
        return
    if tap and MODE_BUTTON.has_point(event.position):
        if not playing:new_round(not challenge)
        return
    if tap and MITT_PICKER.has_point(event.position):
        choose_mitt(floori((event.position.x-MITT_PICKER.position.x)/112.0)-1)
        return
    if tap and PAUSE_BUTTON.has_point(event.position):
        toggle_pause()
        return
    if (tap and Rect2(1056,106,215,49).has_point(event.position)) or (event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_H):
        inspect_hands=not inspect_hands
        queue_redraw()
        return
    if toggle or (tap and event.position.x>1050 and event.position.y>=48 and event.position.y<110):
        var img:Image=load("res://art/defense.webp").get_image()
        if img.is_compressed():img.decompress()
        drill=Drill.new(img)
        ambience.pause_audio(true)
        queue_redraw()
        return
    if event is InputEventKey and event.pressed and not event.echo:
        ambience.unlock()
        match event.keycode:
            KEY_M: volume(remembered if level==0 else 0.0)
            KEY_MINUS, KEY_KP_SUBTRACT: volume(level-.1)
            KEY_EQUAL, KEY_PLUS, KEY_KP_ADD: volume(level+.1)
            KEY_SPACE,KEY_Z: fire()
            KEY_R:
                if challenge:new_round(true)
                else:prepare(kind)
            KEY_T: if not playing:new_round(not challenge)
            KEY_A: choose_mitt(roundi(glove_target/70)-1)
            KEY_D: choose_mitt(roundi(glove_target/70)+1)
            KEY_C: cycle_pitch()
            KEY_P: toggle_pause()
            KEY_RIGHT: inspect_frame(1.0/120)
            KEY_DOWN: inspect_frame(.1)
            KEY_UP: inspect_frame(1.0/240)
            KEY_F: inspect_frame(.85)
            KEY_S: slow = 1.0 if slow<1 else .25
        queue_redraw()
    if (event is InputEventMouseButton and event.device != -1 and event.pressed and event.button_index==1) or (event is InputEventScreenTouch and event.pressed):
        ambience.unlock()
        if event.position.y>642 and event.position.x>804 and event.position.x<=980:
            volume(remembered if level==0 else 0.0)
        elif event.position.y>642 and event.position.x<305: cycle_pitch()
        elif event.position.y>642 and event.position.x>980: slow = 1.0 if slow<1 else .25
        else: fire()
        queue_redraw()

func cel(id:String, frame:int, origin:Vector2, anchor:Vector2, zoom:float, flip:=false):
    if id=="contact" and frame<=6:
        var cam:=Transform2D(0,Vector2.ONE*zoom,0,origin-anchor*zoom)
        fingers.draw(self,strips[id],frame,cam,Rect2(0,0,256,256),Vector2(frame*256,0))
        return
    draw_set_transform(origin,0,Vector2(-zoom if flip else zoom,zoom))
    draw_texture_rect_region(strips[id],Rect2(-anchor,Vector2(256,256)),Rect2(frame*256,0,256,256),attack_ink if id in ["contact","miss"] else Color.WHITE)
    draw_set_transform(Vector2.ZERO)

func draw_ball(pt:Vector2,r:float):
    draw_circle(pt,r+1.5,BLUE)
    draw_circle(pt,r,Color("8c9fb4"))
    draw_circle(pt-Vector2(0,.13*r),r*.89,Color("d5e0eb"))
    draw_circle(pt-Vector2(.09,.24)*r,r*.73,Color("fffdf7"))
    var thread := Color("b3302c")
    for side in [-1,1]:
        var center := pt+Vector2(r*.95*side,0)
        var a := PI if side==1 else 0.0
        draw_arc(center,r*.59,a-1.02,a+1.02,10,thread,.82 if r>7 else 1.1)
        if r>7:
            for i in range(-2,3):
                var dir := Vector2.from_angle(a+i*.39)
                var p := center+dir*r*.59
                var stitch := dir.rotated(.54*side)*r*.108
                draw_line(p-stitch,p+stitch,thread,1.14)

func label(x:float,y:float,txt:String,size:int,color:Color):
    draw_string(ThemeDB.fallback_font,Vector2(x,y),txt,HORIZONTAL_ALIGNMENT_LEFT,-1,size,color)

# Use the same load, stride and follow-through for either outcome. Only a
# timed swing synchronises with the pitch. A miss still sweeps the plate.
func swing_pose(t:float) -> Dictionary:
    var lead := (meeting-swinging)/.6
    var age := (minf(t,meeting)-swinging)/.6+maxf(0,t-meeting)
    var timed := absf(lead-.134)<.092
    var span := lead if timed else .134
    var since := age-span
    if since < -Barrel.ENTRY*span:
        var progress:=age/span
        var frame:=4 if progress<.19 else 5 if progress<.38 else 6
        return {"sheet":"contact","frame":frame,"drive":inverse_lerp(.38,1.0-Barrel.ENTRY,progress)}
    if since < Barrel.FINISH:
        var phase := since/(span*Barrel.ENTRY if since<0 else Barrel.FINISH)
        return {"sheet":"contact","frame":7,"phase":phase}
    # Stay clear of the catcher until the ball has passed. At an early swing
    # the batter holds the finish instead of swinging back into the oncoming pitch.
    var recovery:=minf(since-(.32 if timed else .23),t-caught_at-.075)
    if recovery<.684:
        return {"sheet":"follow","since":since,"recovery":recovery}
    return {"sheet":"contact","frame":0}

func _draw():
    if league.phase!="training":
        league.render(self)
        return
    draw_plate()
    draw_rect(Rect2(12,180,205,45),BLUE)
    label(26,210,"ESC   /   MATCH",20,GOLD)
    draw_training()

func draw_plate():
    if drill:
        drill.draw(self,slow)
        return
    if strips.is_empty():return
    var stance:=BAT+Vector2(league.bat_x,0)
    for pt in [Vector2(640,284),stance,Vector2(770,612)]:
        draw_set_transform(pt,0,Vector2(1,.18))
        draw_circle(Vector2.ZERO,54 if pt.y<300 else 124,Color("21132c55"))
    draw_set_transform(Vector2.ZERO)
    var i:=0
    for at in [-.69,-.59,-.49,-.39,-.29,-.21,-.117,-.033,.033,.18]:
        if time>=at:i+=1
    if time>=0 and time<Delivery.HANDOFF:
        motion.deliver(self,time)
    elif i==0: settle.draw_set(self,time)
    elif i==10:
        settle.draw(self,time)
    else:
        if i<9:wind.draw(self,i,time)
        else:cel("pitch",i,Delivery.MOUND,Delivery.PIVOT,Delivery.SCALE)
    fingers.active=false
    fingers.pitch_time=time
    var flight:=clampf(time/meeting,0,1)
    var load_frame:=int(smoothstep(-.58,.12,time)*4.99*(1-smoothstep(.06,.42,time-caught_at)))
    if swinging==INF:
        if league.phase in ["ready","pitch"] and time<-.46 and load_frame==0:
            batter_ready.pose(league.batter,league.ready_age,time)
            batter_ready.draw(self,stance,Delivery.PLANT,2.4)
        else:
            cel("contact",load_frame,stance,Delivery.PLANT,2.4)
    else:
        var pose := swing_pose(time)
        if pose.sheet=="follow":
            unwind.draw(self,stance,pose.since,pose.recovery)
        elif pose.sheet=="contact" and pose.frame==7:
            sweep.draw(self,stance,Delivery.PLANT,2.4,pose.phase)
        elif pose.frame==6:
            unwind.drive(self,stance,pose.drive)
        else:
            cel(pose.sheet,pose.frame,stance,Delivery.PLANT,2.4)
    draw_receive(time-caught_at)
    if i==8 and time<0:draw_ball(ARM,4.7)
    if time>=0 and (contact or time<caught_at):
        draw_ball(ball_at(time),clampf(4.7+flight*8.3 if not contact else 13/(1+.076*hit.pos.y),2,13))
    elif not secured and not contact and time>=caught_at and loose.pos.y>-5:
        draw_ball(project(loose.pos)+Vector2(0,-loose.pos.y*61),13-loose.pos.y*2)
    if time>=-.033 and time<Delivery.HANDOFF:
        grip.draw(self,time)

func draw_training():
    draw_rect(Rect2(0,0,1280,44),BLUE)
    label(28,31,"10-PITCH  CUP" if challenge else "DIAMOND  RUSH",30,GOLD)
    label(318,31,("T  %+.4f" % time) if paused else ("PITCH    %02d / 10" if challenge else "BULLPEN    /    %02d") % (kind+1),21,Color.WHITE)
    var glove_status := "MITT  LOCKED" if playing else "A / D   MITT"
    if time>=caught_at and not contact:
        glove_status = "SECURED" if secured else "MISSED CATCH"
    label(560,31,glove_status,19,Color.WHITE if secured or time<caught_at else GOLD)
    label(770,31,("EXIT  %d km/h" % exit_speed) if contact else result,26,GOLD)
    label(1098,31,"%s km/h" % Flight.SPEED[kind],26,Color.WHITE)
    draw_rect(Rect2(0,646,1280,74),BLUE)
    label(32,692,"C    FREE PLAY" if challenge else "C    PITCH   %02d / 10" % (kind+1),21,Color.WHITE)
    label(375,693,"SPACE    /    "+prompt(),26,GOLD)
    if playing and time>=0 and time<meeting and swinging==INF:
        var start:=1.0-.226*.6/meeting
        var stop:=1.0-.042*.6/meeting
        draw_rect(Rect2(375,706,320,6),Color("375266"))
        draw_rect(Rect2(375+320*start,706,320*(stop-start),6),Color("5fe5c2"))
        draw_rect(Rect2(372+320*time/meeting,702,6,14),Color.WHITE)
    draw_rect(Rect2(816,661,150,44),Color("1d4052"))
    label(829,690,"M   "+(("%d%%" % roundi(level*100)) if level>0 else "MUTE"),21,Color("a6f5d8") if level>0 else GOLD)
    label(1020,692,"S    SPEED   %s×" % slow,21,Color.WHITE)

    draw_controls()
    draw_round()
    draw_rect(Rect2(1056,52,215,47),BLUE)
    label(1080,83,"G   FIELDING",22,GOLD)

    draw_rect(Rect2(1056,106,215,47),BLUE)
    label(1080,137,"H   HANDS",22,GOLD)
    if inspect_hands and fingers.active:fingers.inspect_pose(self)
