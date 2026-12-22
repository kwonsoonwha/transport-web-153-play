extends Node2D
const Flight = preload("res://flight.gd")
const Delivery = preload("res://delivery.gd")
var motion: Delivery
const W := .86
const ARM := Delivery.MOUND+(Delivery.RELEASE-Delivery.PIVOT)*Delivery.SCALE
const MITT := Vector2(640,372)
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
var strike_pos := Vector2.ZERO

func _ready():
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
            img.fill_rect(Rect2i(7*256+201,47,23,22),Color.TRANSPARENT)
        strips[asset] = ImageTexture.create_from_image(img)
    motion = Delivery.new(strips["pitch"].get_image(),strips["miss"].get_image(),strips["contact"].get_image())
    prepare(0)

func prepare(index: int):
    kind = index
    pitch.aim(kind,Vector2(0,1))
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
    result = ""
    queue_redraw()

func project(p:Vector3) -> Vector2:
    var depth := p.y
    var k := 1.0/(1.0+.076*depth)
    return Vector2(640+p.x*280*k, 532-(210*p.z+28*depth)*k)

func pocket() -> Vector2:
    return MITT + Vector2(glove_offset,0)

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
        prepare(kind)
        playing = true
    elif time>=0 and time<meeting and swinging==INF:
        swinging=time

func step(d:float):
    glove_offset=move_toward(glove_offset,glove_target,d*225)
    var old := time
    time += d
    if old<meeting and time>=meeting:
        var offset := (meeting-swinging)/.60-.134
        var ball := pitch.sample(meeting)
        strike_pos = project(ball)
        # Centre-line power swing. A glancing impact has a shorter exit trajectory.
        var q := Vector3(ball.x/.245,(ball.z-1)/.205,offset/.092).length()
        if swinging!=INF and q<1:
            contact = true
            var speed: float = (1.27*33.4+.207*Flight.SPEED[kind]/3.6)*(.36+.64*pow(1-q*q,.82))
            var angle := clampf(-offset*9.6,-1.38,1.38)
            hit.pos = ball
            hit.velocity = Vector3(sin(angle)*cos(.44),cos(angle)*cos(.44),sin(.44))*speed
            hit.top = 173
            hit.side = 0
            result = "CONTACT"
    if contact:
        hit.advance(time-maxf(old,meeting))
    elif old < caught_at and time>=caught_at:
        var gap := (ball_at(caught_at)-pocket())/Vector2(26,28)
        secured = gap.length_squared() <= 1.0
        result = "SWING & MISS" if swinging!=INF else "CALLED STRIKE"
        if not secured:
            loose.pos = pitch.sample(caught_at)
            loose.velocity = (loose.pos-pitch.sample(caught_at-Flight.DT))/Flight.DT
            loose.top = pitch.top
            loose.side = pitch.side
    if not contact and not secured and time>=caught_at and loose.pos.y>-5:
        loose.advance(time-maxf(old,caught_at))
    if time>=caught_at+1.15:
        playing=false
    queue_redraw()

func _physics_process(d:float):
    if not playing and glove_offset != glove_target:
        glove_offset = move_toward(glove_offset,glove_target,d*225)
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
        prepare(kind)
        playing = true
    paused = true

    var until := time + amount
    while playing and time < until-.000001:
        step(minf(Flight.DT,until-time))
    queue_redraw()

func _input(event):
    if event is InputEventKey and event.pressed and not event.echo:
        match event.keycode:
            KEY_SPACE,KEY_Z: fire()
            KEY_R: prepare(kind)
            KEY_A: if not playing: glove_target=clampf(glove_target-70,-70,70)
            KEY_D: if not playing: glove_target=clampf(glove_target+70,-70,70)
            KEY_C: if not playing: prepare((kind+1)%10)
            KEY_P: paused = not paused
            KEY_RIGHT: inspect_frame(1.0/120)
            KEY_DOWN: inspect_frame(.1)
            KEY_UP: inspect_frame(1.0/240)
            KEY_F: inspect_frame(.85)
            KEY_S: slow = 1.0 if slow<1 else .25
        queue_redraw()
    if (event is InputEventMouseButton and event.device != -1 and event.pressed and event.button_index==1) or (event is InputEventScreenTouch and event.pressed):
        if event.position.y>642 and event.position.x<305 and not playing: prepare((kind+1)%10)
        elif event.position.y>642 and event.position.x>980: slow = 1.0 if slow<1 else .25
        else: fire()
        queue_redraw()

func cel(id:String, frame:int, origin:Vector2, anchor:Vector2, zoom:float, flip:=false):
    draw_set_transform(origin,0,Vector2(-zoom if flip else zoom,zoom))
    draw_texture_rect_region(strips[id],Rect2(-anchor,Vector2(256,256)),Rect2(frame*256,0,256,256))
    draw_set_transform(Vector2.ZERO)

func draw_ball(pt:Vector2,r:float):
    draw_circle(pt,r+1.5,BLUE)
    draw_circle(pt,r,Color.WHITE)
    draw_arc(pt+Vector2(-r*.8,0),r*.72,-1,1,9,Color("c23b3a"),1.8)
    draw_arc(pt+Vector2(r*.8,0),r*.72,PI-1,PI+1,9,Color("c23b3a"),1.8)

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
    if since < .055:
        var frame := clampi(4+int(age/span*3.5),4,7)
        return {"sheet":"contact","frame":frame}
    # Stay clear of the catcher until the ball has passed. At an early swing
    # the batter holds the finish instead of swinging back into the oncoming pitch.
    var recovery := minf(since-(.32 if timed else .165),t-caught_at-.075)
    if recovery < 0:
        return {"sheet":"contact","frame":8}
    if contact:
        if recovery < .28:
            return {"sheet":"reset","phase":recovery/.28}
        recovery += .126
    if recovery < .051:
        return {"sheet":"miss","frame":6}
    if recovery < .116:
        return {"sheet":"miss","frame":7}
    if recovery < .406:
        return {"sheet":"balance","phase":(recovery-.116)/.29}
    if recovery < .49:
        return {"sheet":"miss","frame":3}
    if recovery < .559:
        return {"sheet":"miss","frame":4}
    return {"sheet":"contact","frame":0}

func _draw():
    if strips.is_empty():return
    for pt in [Vector2(640,284),BAT,Vector2(770+glove_offset,612)]:
        draw_set_transform(pt,0,Vector2(1,.18))
        draw_circle(Vector2.ZERO,54 if pt.y<300 else 124,Color("21132c55"))
    draw_set_transform(Vector2.ZERO)
    var i:=0
    for at in [-.69,-.59,-.49,-.39,-.29,-.21,-.117,-.033,.033,.18]:
        if time>=at:i+=1
    if time>caught_at+.55:i=0
    if time>=0 and time<Delivery.HANDOFF:
        motion.deliver(self,time)
    else:
        cel("pitch",i,Delivery.MOUND,Delivery.PIVOT,Delivery.SCALE)
    var flight:=clampf(time/meeting,0,1)
    var load_frame:=int(smoothstep(-.58,.12,time)*4.99*(1-smoothstep(.06,.42,time-caught_at)))
    if swinging==INF:
        cel("contact",load_frame,BAT,Delivery.PLANT,2.4)
    else:
        var pose := swing_pose(time)
        if pose.sheet=="reset":
            motion.reset_after_contact(self,BAT,pose.phase)
        elif pose.sheet=="balance":
            motion.recover(self,BAT,pose.phase)
        else:
            cel(pose.sheet,pose.frame,BAT,Delivery.PLANT,2.4)
    var reach:=smoothstep(meeting-.16,meeting-.07,time)
    var glove_frame:=clampi(int((time+W)*7),0,5)
    if reach>.24:glove_frame=6
    if secured and time>=caught_at+.056:glove_frame=7
    # Keep both cleats grounded. Frame 7 already has the closed mitt lower and inward.
    var root:=pocket()+Vector2(58,107)*2.24
    cel("catch",glove_frame,root,Vector2(110,189),2.24,true)
    if i==8 and time<0:draw_ball(ARM,4.7)
    if time>=0 and (contact or time<caught_at):
        draw_ball(ball_at(time),clampf(4.7+flight*8.3 if not contact else 13/(1+.076*hit.pos.y),2,13))
    elif secured and time< caught_at+.056:
        var sink := smoothstep(0,.056,time-caught_at)
        draw_ball(ball_at(caught_at).lerp(pocket(),sink),lerpf(13,6,sink))
    elif not secured and not contact and time>=caught_at and loose.pos.y>-5:
        draw_ball(project(loose.pos)+Vector2(0,-loose.pos.y*61),13-loose.pos.y*2)
    draw_rect(Rect2(0,0,1280,64),BLUE)
    label(28,43,"DIAMOND  RUSH",30,GOLD)
    label(318,42,("T  %+.4f" % time) if paused else "BULLPEN    /    01",21,Color.WHITE)
    var glove_status := "A / D   MITT"
    if time>=caught_at and not contact:
        glove_status = "SECURED" if secured else "MISSED CATCH"
    label(560,42,glove_status,19,Color.WHITE if secured or time<caught_at else GOLD)
    label(770,43,result,26,GOLD)
    label(1098,43,"%s km/h" % Flight.SPEED[kind],26,Color.WHITE)
    draw_rect(Rect2(0,646,1280,74),BLUE)
    label(32,692,"C    PITCH   %02d / 10" % (kind+1),21,Color.WHITE)
    label(446,693,"SPACE    /    "+("START" if not playing else ("SWING" if time<meeting and swinging==INF else "FOLLOW")),26,GOLD)
    label(1020,692,"S    SPEED   %s×" % slow,21,Color.WHITE)
