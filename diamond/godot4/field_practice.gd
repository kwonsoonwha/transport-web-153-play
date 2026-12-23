extends RefCounted
const Leather = preload("res://field_glove.gd")
const D = preload("res://delivery.gd")
const ROLES := ["1B","2B","3B","SS","LF","CF","RF"]
const PLAY := ["SHORT HOP","QUICK PICK","HARD LINER","BACKHAND","FLY BALL","DEEP FLY","LINE DRIVE"]
const CLOSE := [.112,.071,.083,.076,.126,.135,.106]
const WIDTH := [1.22,.97,1.05,.98,1.08,1.1,1.07]
const DEPTH := [1.14,.84,1.02,.9,1.2,1.27,1.18]
const ENTRY := [-226.0,247.0,-380.0,285.0,-136.0,98.0,205.0]
const GRAVITY := 680.0
const FLOOR_Y := 132.0
const START := -.54
const END := .92
const BLUE := Color("112337")
const GOLD := Color("ffce55")
var role:int
var high:bool
var body:Texture2D
var upper:Texture2D
var forearm:Texture2D
var free:Texture2D
var glove:Leather
var shoulder:Vector2
var elbow:Vector2
var wrist:Vector2
var open:Vector2
var free_pivot:Vector2
var palm:Vector2
var angle:float
var t:=START
var caught:=false
var offset:=Vector2.ZERO
var target:=0.0
var aim:=0.0
var running:=false
var paused:=false
const Ground=preload("res://field.gd")
var atlas:Image
var elbow_cap:Texture2D
var shoulder_cap:Texture2D
var free_cap:Texture2D
var lane:=0

func cap(src:Image,pt:Vector2,r:float)->Texture2D:
    var patch:=Image.create(144,144,false,Image.FORMAT_RGBA8)
    for y in range(int(pt.y-r),int(pt.y+r)+1):
        for x in range(int(pt.x-r),int(pt.x+r)+1):
            if pt.distance_to(Vector2(x,y))<=r:patch.set_pixel(x,y,src.get_pixel(x,y))
    return ImageTexture.create_from_image(patch)

func _init(sheet:Image):
    atlas=sheet
    select(0)

func select(index:int):
    role=posmod(index,7)
    high=role>=4
    # The low scoop and overhead receive cels both have an empty pocket.
    var cel:=atlas.get_region(Rect2i(432,144 if high else 0,144,144))
    var original:=cel.duplicate() as Image
    var leather:Texture2D
    if high:
        shoulder=Vector2(86,44)
        elbow=Vector2(93,35)
        wrist=Vector2(91,23)
        open=Vector2(87,14)
        free_pivot=Vector2(46,65)
        palm=Vector2(62,55)
        leather=D.cut(cel,[Vector2(75,3),Vector2(100,3),Vector2(100,23),Vector2(91,25),Vector2(85,24),Vector2(75,17)],true)
        forearm=D.cut(cel,[Vector2(85,21),Vector2(100,21),Vector2(100,39),Vector2(90,39),Vector2(86,34)],true)
        upper=D.cut(cel,[Vector2(83,33),Vector2(100,33),Vector2(100,52),Vector2(91,51),Vector2(85,46)],true)
        free=D.cut(cel,[Vector2(42,66),Vector2(46,62),Vector2(56,56),Vector2(59,49),Vector2(67,49),Vector2(68,59),Vector2(49,71),Vector2(42,70)],false)
        # Restore the jersey beneath the hand with neighboring fabric.
        for y in range(49,71):
            for x in range(44,68):
                if y<59 and x<56 or y>=59 and x<50:continue
                if x<56 and y<63-(x-50)*.75:continue
                if x<68 and y<71-(x-49)*.60:
                    cel.set_pixel(x,y,cel.get_pixel(78-(x%8),y))
    else:
        elbow=Vector2(88,92)
        wrist=Vector2(84,104)
        open=Vector2(76,115)
        free_pivot=Vector2(55,88)
        palm=Vector2(65,102)
        leather=D.cut(cel,[Vector2(63,112),Vector2(74,105),Vector2(82,102),Vector2(88,104),Vector2(90,113),Vector2(83,128),Vector2(63,128)],true)
        forearm=D.cut(cel,[Vector2(79,104),Vector2(83,90),Vector2(94,91),Vector2(87,106),Vector2(79,106)],true)
        free=D.cut(cel,[Vector2(50,90),Vector2(60,85),Vector2(65,94),Vector2(74,100),Vector2(70,110),Vector2(59,110),Vector2(57,100)],true)
    elbow_cap=cap(original,elbow,5.4 if high else 6.7)
    free_cap=cap(original,free_pivot,6.2)
    if high:shoulder_cap=cap(original,shoulder,7.4)
    lane=0
    angle=(open-wrist).angle()+PI*.5
    body=ImageTexture.create_from_image(cel)
    glove=Leather.new(leather,open,angle,WIDTH[role],DEPTH[role])
    target=0
    reset()

func reset():
    t=START
    aim=target
    running=false
    paused=false
    caught=false
    offset=Vector2.ZERO

func hand(time:float,steer:float,held:bool)->Transform2D:
    var reach:=1.0-smoothstep(-.39,-.02,time)
    var pull:=smoothstep(.095,.43 if high else .32,time) if held else 0.0
    var shock:=sin(PI*smoothstep(0,.19,time)) if held else 0.0
    var lift:=1.77*pull+.48*reach+.17*shock if high else 0.0
    var bend:float=steer*(.70 if high else -.65)*(1.0-pull)
    bend+=(-1.27*pull-.30*reach+.17*shock if high else .61*pull+.21*reach-.095*shock)
    var turn:float=bend+(.42*pull if not high else .0)
    if role==3: turn+=.48*(1.0-pull)
    var base:=shoulder+(elbow-shoulder).rotated(lift) if high else elbow
    var grip:=base+(wrist-elbow).rotated(bend)
    return Transform2D(angle+turn,grip+(open-wrist).rotated(turn))

func incoming(time:float)->Vector2:
    # Horizontal distance and height in native cel pixels. t=0 is the
    # crossing of the glove plane, independent of the player's inputs.
    var x:float=open.x+lane*12.0+ENTRY[role]*time
    # Three fixed feeds. The high hop or lower fly on the left requires
    # reaching across the body. The ball never steers towards the mitt.
    var cross_y:=open.y+((9 if high else -12) if lane<0 else 0)
    var y:float
    if role in [0,1,3]:
        var hop:float=[.111,.145,0,.125][role]
        var dt:=time+hop
        var speed:float=(FLOOR_Y-cross_y)/hop+.5*GRAVITY*hop
        y=FLOOR_Y+dt*(-speed if dt>=0 else speed/.69)+.5*GRAVITY*dt*dt
    else:
        var descent:float=[0,0,38,0,168,186,114][role]
        y=cross_y+time*(descent+.5*GRAVITY*time)
    # A missed ball continues forward, including subsequent hops.
    if y>FLOOR_Y and time>0:
        var slope:float
        if role in [0,1,3]:
            var hop:float=[.111,.145,0,.125][role]
            slope=-(FLOOR_Y-cross_y)/hop+.5*GRAVITY*hop
        else:slope=[0,0,38,0,168,186,114][role]
        var impact:=sqrt(slope*slope+2*GRAVITY*(FLOOR_Y-cross_y))
        var left:=time-(impact-slope)/GRAVITY
        var rebound:=impact*.57
        while rebound>1 and left>2*rebound/GRAVITY:
            left-=2*rebound/GRAVITY
            rebound*=.57
        y=FLOOR_Y if rebound<=1 else FLOOR_Y+left*(.5*GRAVITY*left-rebound)
    return Vector2(x,y)

func advance(dt:float):
    var old:=t
    t=minf(END,t+dt)
    if old<0 and t>=0:
        var cross:=move_toward(aim,target,-old*5.5)
        var pose:=hand(0,cross,false)
        var local:=pose.affine_inverse()*incoming(0)
        var axes:=Vector2(7.0*glove.width,7.4*glove.depth)
        caught=(local/axes).length_squared()<=1
        if caught:offset=local
    aim=move_toward(aim,target,dt*5.5) if t<0 or not caught else cross_aim(old,dt)
    if t>=END:running=false

func cross_aim(old:float,dt:float)->float:
    return move_toward(aim,target,minf(-old,dt)*5.5) if old<0 else aim

func pose_leather():
    var ready:=1.0-smoothstep(-.32,-.018,t)
    var clamp_time:float=CLOSE[role]
    var f:=smoothstep(.002,clamp_time,t) if caught else 0.0
    var thumb:=smoothstep(.014,clamp_time+.017,t) if caught else 0.0
    var release:=smoothstep(.31,.46,t) if caught else 0.0
    glove.shape(.51*ready+f*(1-.79*release),.48*ready+thumb*(1-.82*release),smoothstep(.012,.061,t)*(1-release) if caught else 0.0)

func free_hand(time:float,held:bool)->Vector2:
    if not held:return palm
    var join:=hand(.43,0,true).origin
    var transfer:=smoothstep(.17,.43,time)
    var exit:=smoothstep(.43,.60 if role==1 else .69,time)
    return palm.lerp(join,transfer)+(Vector2(-10,3) if high else Vector2(-13,6))*exit

func ball()->Vector2:
    if not caught:return incoming(t)
    var in_glove:=hand(t,aim,true)*(offset*(1-smoothstep(0,.056,t)))
    if t<.43:return in_glove
    return free_hand(t,true)

func controls(event:InputEvent)->int:
    var key:=0
    if event is InputEventKey and event.pressed and not event.echo:
        key=event.keycode
    elif (event is InputEventMouseButton and event.device!=-1 and event.pressed and event.button_index==1) or (event is InputEventScreenTouch and event.pressed):
        var p:Vector2=event.position
        if p.y<105 and p.x>1000:key=KEY_G
        elif p.y>642:
            if p.x<211:key=KEY_C
            elif p.x<350:key=KEY_A
            elif p.x<491:key=KEY_R
            elif p.x<632:key=KEY_D
            elif p.x<905:key=KEY_SPACE
            elif p.x<1070:key=KEY_P
            else:key=KEY_S
        elif p.y<136 and p.x<240:key=KEY_C
        else:key=KEY_SPACE
    match key:
        KEY_A: target=maxf(-1,target-1)
        KEY_D: target=minf(1,target+1)
        KEY_C: select(role+1)
        KEY_R:
            target=0
            lane=0
            reset()
        KEY_SPACE,KEY_Z:
            if not running:
                if t>=END:lane=1 if lane==0 else (-1 if lane==1 else 0)
                reset()
                running=true
            else:paused=not paused
        KEY_P: paused=not paused
        KEY_RIGHT,KEY_DOWN,KEY_UP:
            if not running:reset()
            running=true
            paused=true
            advance(.1 if key==KEY_DOWN else (1.0/120 if key==KEY_RIGHT else 1.0/240))
    return key

func part(c:Node2D,cam:Transform2D,tex:Texture2D,pivot:Vector2,place:Vector2,turn:float):
    c.draw_set_transform_matrix(cam*Transform2D(turn,place))
    c.draw_texture(tex,-pivot)

func turf(c:Node2D):
    Ground.gradient(c,167,650,Color("125a46"),Color("208751"))
    for i in range(-10,10,2):
        var x:=i*80
        c.draw_colored_polygon(PackedVector2Array([Vector2(640+x,167),Vector2(720+x,167),
            Vector2(640+(x+80)*3,650),Vector2(640+x*3,650)]),Color("90e47f24"))
    for y in [177,196,225,264,319,393,486,607]:
        Ground.gradient(c,y,y+(y-150)*.19,Color("b8ffa910"),Color("dbffcf05"))
    var rand:=RandomNumberGenerator.new()
    rand.seed=830+role
    if not high:
        Ground.gradient(c,322,650,Color("934830"),Color("d88e54"))
        for i in 430:
            var point:=Vector2(rand.randf()*1280,rand.randf_range(325,647))
            c.draw_line(point,point+Vector2(rand.randf_range(1,6),0),Color("ffe09645") if i%2 else Color("5e2f2560"),1.4)
        if role in [0,2]:
            var line:=1 if role==0 else -1
            var bag:=Vector2(640+line*188,618)
            Ground.chalk(c,rand,bag-Vector2(line*307,296),bag+Vector2(line*32,30),6)
            Ground.bag(c,bag,line,43)
        Ground.scuff(c,rand,Vector2(640,602),Vector2(177,13),.01)
    c.draw_rect(Rect2(544,78,192,26),Color("061621"))
    c.call("label",592,97,"DEFENSE",21,GOLD)

func draw(c:Node2D,speed:float):
    turf(c)
    var zoom:=3.42 if high else 4.32
    var cam:=Transform2D(0,Vector2.ONE*zoom,0,Vector2(640,606)-Vector2(72,135)*zoom)
    var pose:=hand(t,aim,caught)
    var rise:=1.0-smoothstep(-.39,-.02,t)
    var pull:=smoothstep(.095,.43 if high else .32,t) if caught else 0.0
    var shock:=sin(PI*smoothstep(0,.19,t)) if caught else 0.0
    var lift:=1.77*pull+.48*rise+.17*shock if high else 0.0
    var base:=shoulder+(elbow-shoulder).rotated(lift) if high else elbow
    var grip:=pose*Vector2(0,open.distance_to(wrist))
    var bend:=(wrist-elbow).angle_to(grip-base)
    c.draw_set_transform(Vector2(640,598),0,Vector2(1,.12))
    c.draw_circle(Vector2.ZERO,173,Color("21132c66"))
    # Knees absorb the catch. Leave the shoe soles fixed and move both
    # shoulders, the hands and the secured ball with the same torso.
    var field_cam:=cam
    var crouch:float=(2.4 if high else -4.7)*rise+(3.0 if role==2 else 1.6)*shock-2.6*pull
    var drift:float=(1 if role in [0,3,4] else -1)*(2.7*rise-2.1*pull)
    var shift:=Vector2(drift,crouch)
    var hips:=73 if high else 87
    var shins:=124
    var axis:=Vector2(-shift.x,shins-hips-shift.y)/(shins-hips)
    var pants:=Transform2D(Vector2.RIGHT,axis,shift+Vector2(0,hips)-axis*hips)
    c.draw_set_transform_matrix(field_cam)
    var boot:=Rect2(0,shins,144,144-shins)
    c.draw_texture_rect_region(body,boot,boot)
    c.draw_set_transform_matrix(field_cam*pants)
    var legs:=Rect2(0,hips,144,shins-hips)
    c.draw_texture_rect_region(body,legs,legs)
    cam=field_cam*Transform2D(0,shift)
    c.draw_set_transform_matrix(cam)
    var shirt:=Rect2(0,0,144,hips)
    c.draw_texture_rect_region(body,shirt,shirt)
    if high:
        part(c,cam,shoulder_cap,shoulder,shoulder,0)
        part(c,cam,upper,shoulder,shoulder,lift)
    part(c,cam,elbow_cap,elbow,base,lift)
    part(c,cam,free_cap,free_pivot,free_pivot,0)
    part(c,cam,forearm,elbow,base,bend)
    pose_leather()
    glove.layer(c,cam*pose,false)
    var point:=(cam if caught else field_cam)*ball()
    var radius:=3.45*zoom
    if (not caught or t<.43) and (running or t>START):
        if point.y>30 and point.y<670:
            c.call("draw_ball",point,radius)
            if caught and t<.43:glove.layer(c,cam*pose,true)
    var location:=free_hand(t,caught)
    var vector:=location-free_pivot
    var dir:=palm-free_pivot
    var scale_x:=vector.length()/dir.length()
    c.draw_set_transform_matrix(cam*Transform2D(vector.angle(),Vector2(scale_x,1),0,free_pivot)*Transform2D(-dir.angle(),Vector2.ZERO))
    c.draw_texture(free,-free_pivot)
    c.draw_set_transform(Vector2.ZERO)
    if caught and t>=.43:
        c.call("draw_ball",point,radius)
    c.draw_rect(Rect2(0,0,1280,48),BLUE)
    c.call("label",25,33,"FIELDING    /    "+ROLES[role],25,GOLD)
    c.call("label",315,33,PLAY[role],22,Color.WHITE)
    var status:="READY" if not running and t==START else "TRACK"
    if t>=0:status=("TRANSFER" if t>=.43 else "IN GLOVE") if caught else "MISSED"
    c.call("label",590,33,status,23,GOLD)
    c.call("label",847,33,"T  %+.4f" % t,19,Color.WHITE)
    c.call("label",1080,33,"G    BULLPEN",21,GOLD)
    c.draw_rect(Rect2(0,646,1280,74),BLUE)
    var titles:=["C   NEXT  "+ROLES[(role+1)%7],"A   LEFT","R   RESET","D   RIGHT","SPACE   "+("START" if not running else "PLAY" if paused else "PAUSE"),"P   PAUSE","S   %.2fx" % speed]
    var xl:=[0,211,350,491,632,905,1070,1280]
    for i in 7:
        var active:bool=(i==1 and target<0 or i==3 and target>0 or i==2 and target==0)
        c.draw_rect(Rect2(xl[i]+4,656,xl[i+1]-xl[i]-8,53),Color("236350" if active else "1d4052"))
        c.call("label",xl[i]+20,690,titles[i],20,GOLD if i==4 else Color.WHITE)
