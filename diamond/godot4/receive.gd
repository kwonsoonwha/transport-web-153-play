extends RefCounted
# All paths below are in the original PixelLab catch cel. Keep a single source
# for the sleeve, palm, thumb, lacing and bare hand during approach and recoil.
const D = preload("res://delivery.gd")
const POCKET := Vector2(168,82)
const SHOULDER := Vector2(135,102)
const CUFF := Vector2(170,94)
const UPPER := 25.0
const LOWER := 15.0
const Surface = preload("res://mitt_surface.gd")
var leather: Surface
var forearm: Texture2D
var cuff: Texture2D
const FREE_ELBOW := Vector2(58,114)
const WRIST := Vector2(47,132)
var body: Texture2D
var sleeve: Texture2D
var free_arm: Texture2D
var fist: Texture2D
var fingers: Texture2D
var elbow_cap: Texture2D

# Skin the original PixelLab cel in the plate frame. The upper body follows
# the arm, the belt shifts less, and the cleats stay on the dirt.
const COLS := [0,48,65,81,98,110,120,136,153,170,192,256]
const ROWS := [0,98,108,116,124,130,133,138,143,148,153,158,163,167,171,191,256]
var joints := PackedVector2Array()
var uv := PackedVector2Array()
var skin_indices := PackedInt32Array()
var knee_indices := PackedInt32Array()
var colors := PackedColorArray([Color.WHITE])

func bind_stance():
    var stride:=COLS.size()
    for y in ROWS:
        for x in COLS:
            var i:=uv.size()
            uv.append(Vector2(x,y)/256.0)
            if x==COLS[-1] or y==ROWS[-1]:continue
            var face:=PackedInt32Array([i,i+1,i+stride,i+stride,i+1,i+stride+1])
            skin_indices.append_array(face)
            if x>=120 and x<192 and y>=133:knee_indices.append_array(face)
    joints.resize(uv.size())

static func stance_point(point:Vector2,shift:float,upper:Transform2D)->Vector2:
    # The shin guard follows the knee. Keep more load on the inside leg,
    # with the opposite thigh extending towards the planted ankle.
    if point.y>=171:return point
    var hip:=smoothstep(102,150,point.y)
    var outside:=clampf((point.x-110)/40,-1,1)
    var knee:=smoothstep(108,139,point.y)*smoothstep(.20,1.0,absf(outside))
    var weight:=1.0-.49*hip-knee*(.31+.032*outside*shift/31.25)
    var ankle:=smoothstep(146,171,point.y)
    var squat:=1.0-smoothstep(133,170,point.y)
    var height:=upper*point-point
    var load:=absf(shift)/31.25
    return point+Vector2(height.x*squat+shift*weight*(1-ankle),
        (height.y+load*(hip*1.15-knee*.48))*squat)

func pose_stance(shift:float,upper:Transform2D):
    for i in uv.size():
        joints[i]=stance_point(uv[i]*256,shift,upper)

func draw_stance(c:Node2D,plate:Transform2D,front:bool):
    c.draw_set_transform_matrix(plate)
    RenderingServer.canvas_item_add_triangle_array(c.get_canvas_item(),
        knee_indices if front else skin_indices,joints,colors,uv,
        PackedInt32Array(),PackedFloat32Array(),body.get_rid())

func _init(cel:Image,closed:Image):
    bind_stance()
    # The low elbow is hidden by the jersey in the extension cel. Reuse the
    # rounded compression sleeve below the cuff in the bent-arm cel.
    elbow_cap = D.cut(closed,[Vector2(143,124),Vector2(153,120),Vector2(158,111),
        Vector2(168,111),Vector2(168,130),Vector2(143,130)],false)
    sleeve = D.cut(cel,[Vector2(130,90),Vector2(145,89),Vector2(158,94),Vector2(161,102),
        Vector2(157,116),Vector2(144,116),Vector2(130,107)],false)
    cuff = D.cut(cel,[Vector2(161,98),Vector2(166,94),Vector2(173,96),
        Vector2(175,103),Vector2(169,108),Vector2(161,106)],false)
    forearm = D.cut(cel,[Vector2(160,95),Vector2(170,93),Vector2(176,99),
        Vector2(176,112),Vector2(159,112)],false)
    var skin := D.cut(cel,[Vector2(149,60),Vector2(190,60),Vector2(190,94),
        Vector2(179,98),Vector2(175,98),Vector2(170,94),Vector2(161,95),
        Vector2(149,92)],false)
    leather = Surface.new(skin)
    cel.fill_rect(Rect2i(145,60,45,56),Color.TRANSPARENT)
    cel.fill_rect(Rect2i(142,90,3,25),Color.TRANSPARENT)
    # Keep the band under the heel of the hand. The middle and ring fingers
    # close separately from the outside of the fist.
    fingers=D.cut(cel,[Vector2(42,142),Vector2(45,139),Vector2(51,140),
        Vector2(52,146),Vector2(43,148)],false)
    fist=D.cut(cel,[Vector2(41,129),Vector2(54,132),Vector2(56,142),
        Vector2(52,149),Vector2(34,149),Vector2(34,136)],false)
    free_arm=D.cut(cel,[Vector2(40,133),Vector2(42,114),Vector2(53,105),
        Vector2(66,111),Vector2(66,121),Vector2(54,135)],false)
    for y in range(111,149):
        for x in range(32,66):
            if y>=118 or x <= 53+(y-111)*1.24:
                if x<56 or y<129:
                    cel.set_pixel(x,y,Color.TRANSPARENT)
    body=ImageTexture.create_from_image(cel)

static func motion(age:float,duration:float)->Transform2D:
    var u := smoothstep(0,duration,age)
    # Start behind the knee. Unfold the elbow before cocking the wrist.
    var tuck := smoothstep(-1.27,-.89,age)
    var load := smoothstep(-.865,-.61,age)
    var lift := smoothstep(-.61,-.038,age)
    var cock := smoothstep(-.585,-.028,age)
    var roll := 1.69*(1.0-cock)+.11*sin(PI*cock)+.24*(1.0-tuck)
    var rest := Vector2(156,132)+Vector2(-5,2)*(1.0-load)+Vector2(8,-5)*(1.0-tuck)
    var grip := rest.lerp(CUFF,lift)+Vector2(3.5,1)*sin(PI*lift)
    var center := grip-(CUFF-POCKET).rotated(roll)
    var rebound := sin(PI*smoothstep(duration,.355,age))
    center += Vector2(-14.5,12)*u+Vector2(-1,2)*sin(PI*u)+Vector2(2,-1.6)*rebound
    return Transform2D(roll-.19*u-.12*sin(PI*u)+.085*rebound,center)

static func elbow(grip:Vector2)->Vector2:
    var axis := grip-SHOULDER
    var d := clampf(axis.length(),UPPER-LOWER,UPPER+LOWER)
    var along := (UPPER*UPPER-LOWER*LOWER+d*d)/(2*d)
    var bend := sqrt(maxf(0,UPPER*UPPER-along*along))
    return SHOULDER+Vector2(along,bend).rotated(axis.angle())

static func fold(age:float,secured:bool)->Vector2:
    var ready := 1.0-smoothstep(-.15,-.004,age)
    var pinch := smoothstep(.003,.086,age) if secured else 0.0
    var wrap := smoothstep(.014,.113,age) if secured else 0.0
    var give := smoothstep(.113,.245,age) if secured else 0.0
    return Vector2(.24*ready+.36*pinch-.009*give,-.29*ready-.43*wrap+.012*give)

func render(c:Node2D,camera:Transform2D,hand:Transform2D,age:float,secured:bool,ball:Vector2,shift:float):
    var brace := smoothstep(-.145,-.018,age)-smoothstep(.055,.3,age)
    var pull := smoothstep(.014,.143,age) if secured else 0.0
    # Lower the hips and settle onto the heels as the pitcher winds up.
    # The cleats stay planted. The transform is exactly neutral at contact.
    var crouch := smoothstep(-1.29,-.88,age)
    var load := 1.0-smoothstep(-.84,-.26,age)
    var base := camera
    var hips := Vector2(110,133)
    var down := -10.0*(1.0-crouch)+2.5*load
    var lean := -.044*sin(PI*load)
    var upper_pose:=Transform2D(lean,hips+Vector2(0,down))*Transform2D(0,-hips)
    var plate:=base*Transform2D(0,Vector2(-shift,0))
    pose_stance(shift,upper_pose)
    camera = base*upper_pose
    var guard := smoothstep(-1.29,-.91,age)-smoothstep(-.61,-.21,age)
    var rear := Transform2D(-.85*guard+.13*brace+.36*pull,FREE_ELBOW)
    var wrist := rear*(WRIST-FREE_ELBOW)
    var knuckles := Transform2D(.24*brace-.17*pull,wrist)
    c.draw_set_transform_matrix(camera*rear)
    c.draw_texture(free_arm,-FREE_ELBOW)
    c.draw_set_transform_matrix(camera*knuckles)
    c.draw_texture(fist,-WRIST)
    c.draw_texture(fingers,-WRIST+Vector2(-.42,-.85)*brace)
    for i in 3:
        var p:=Vector2(-2+i*2.9,11-.65*i)-Vector2(.42,.85)*brace
        c.draw_line(p,p+Vector2(.45,-1.8),Color("6e291e"),.81)
        c.draw_line(p+Vector2(.9,-1.2),p+Vector2(1.45,-2.7),Color("ffbe86"),.75)
    c.draw_line(Vector2(-6.1,7.4),Vector2(-3.55,5.5),Color("ffdfac"),1.0)
    c.draw_line(Vector2(-3.6,-4),Vector2(4.3,.2),Color("ff625491"),.86)
    draw_stance(c,plate,false)
    var grip := hand*(CUFF-POCKET)
    var joint := elbow(grip)
    var axis := joint-SHOULDER
    var upper := Transform2D(axis.angle(),Vector2(UPPER/27,1),0,SHOULDER)
    c.draw_set_transform_matrix(camera*upper)
    c.draw_texture(sleeve,-SHOULDER)
    c.draw_set_transform_matrix(camera*Transform2D(axis.angle(),joint))
    c.draw_texture(elbow_cap,Vector2(-156,-120))
    var fore := Transform2D((joint-grip).angle()-Vector2(-4,13).angle(),grip)
    c.draw_set_transform_matrix(camera*fore)
    c.draw_texture(forearm,-CUFF)
    c.draw_texture(cuff,-Vector2(167,98))
    leather.render(c,camera*hand,fold(age,secured),age,secured,ball)
    # The low glove emerges from behind the catcher's padded knee.
    draw_stance(c,plate,true)
    c.draw_set_transform(Vector2.ZERO)
