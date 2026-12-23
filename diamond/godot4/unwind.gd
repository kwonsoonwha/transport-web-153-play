extends RefCounted
# The return starts only after the bat clears the plate. The player turns
# under the helmet, leading with the elbows. All cuts are original PixelLab cels.
const D = preload("res://delivery.gd")
const BELT := Vector2(117,128)
const NECK := Vector2(121,80)
const GRIP := Vector2(121,124)
const TURN := .207
var jacket:Texture2D
var hem:Texture2D
var waist:Texture2D
var legs:Texture2D
var shoe:Texture2D
var side:Texture2D
var face:Texture2D
var front:Texture2D
var plant:Texture2D
var bat:Texture2D
var sleeve:Texture2D
var camera:Transform2D
var ready:Texture2D
var ready_grip:Texture2D
var ready_arm:Texture2D
var upright:Texture2D
var standing:Texture2D
var collar:Texture2D
var chest:Texture2D
const REST := Vector2(137,91)

func _init(contact:Image,miss:Image):
    # Keep both gloves, handle, barrel and end cap in a single local frame.
    var stance := contact.get_region(Rect2i(0,0,256,256))
    ready_grip = D.cut(stance,[Vector2(33,29),Vector2(53,29),Vector2(94,61),Vector2(116,75),Vector2(128,81),Vector2(133,81),Vector2(153,91),Vector2(165,93),Vector2(164,108),Vector2(149,106),Vector2(147,100),Vector2(137,104),Vector2(134,98),Vector2(127,92),Vector2(118,84),Vector2(32,47)],true)
    ready_arm = D.cut(stance,[Vector2(99,101),Vector2(109,96),Vector2(124,100),Vector2(134,95),Vector2(139,104),Vector2(134,110),Vector2(113,115),Vector2(103,110)],false)
    stance.fill_rect(Rect2i(130,89,35,28),Color.TRANSPARENT)
    stance.fill_rect(Rect2i(134,81,55,9),Color.TRANSPARENT)
    ready = ImageTexture.create_from_image(stance)
    var straight := miss.get_region(Rect2i(3*256,0,256,256))
    standing = D.cut(straight,[Vector2(83,132),Vector2(97,132),Vector2(111,119),Vector2(134,119),Vector2(151,155),Vector2(151,201),Vector2(83,201)],false)
    collar = D.cut(straight,[Vector2(104,69),Vector2(123,72),Vector2(133,83),Vector2(133,99),Vector2(104,98)],false)
    chest = D.cut(straight,[Vector2(100,82),Vector2(127,85),Vector2(128,100),Vector2(99,100)],false)
    upright = D.cut(straight,[Vector2(78,30),Vector2(147,30),Vector2(147,82),Vector2(139,91),Vector2(124,101),Vector2(112,103),Vector2(106,114),Vector2(82,115)],false)
    var back := contact.get_region(Rect2i(8*256,0,256,256))
    var arm := miss.get_region(Rect2i(7*256,0,256,256))
    hem = D.cut(back,[Vector2(104,108),Vector2(132,108),Vector2(132,124),Vector2(104,124)],false)
    var belt := miss.get_region(Rect2i(4*256,0,256,256))
    waist = D.cut(belt,[Vector2(95,106),Vector2(128,106),Vector2(128,132),Vector2(95,132)],false)
    var head := contact.get_region(Rect2i(6*256,0,256,256))
    side = D.cut(head,[Vector2(90,38),Vector2(155,38),Vector2(155,92),Vector2(121,92),Vector2(92,80)],false)
    face = D.cut(arm,[Vector2(90,34),Vector2(151,34),Vector2(151,81),Vector2(131,90),Vector2(125,92),Vector2(109,81),Vector2(90,77)],false)
    plant = D.cut(arm,[Vector2(53,132),Vector2(140,132),Vector2(140,204),Vector2(50,204)],false)
    bat = D.cut(arm,[Vector2(30,121),Vector2(99,121),Vector2(105,115),Vector2(132,114),Vector2(136,118),Vector2(204,110),Vector2(204,134),Vector2(136,128),Vector2(105,129),Vector2(96,129),Vector2(32,131)],false)
    sleeve = D.cut(arm,[Vector2(87,103),Vector2(99,104),Vector2(112,114),Vector2(105,121),Vector2(85,114)],false)
    front = D.cut(arm,[Vector2(80,81),Vector2(109,80),Vector2(131,83),Vector2(147,82),Vector2(140,114),Vector2(131,115),Vector2(122,121),Vector2(106,116),Vector2(96,120),Vector2(78,113)],false)
    back.fill_rect(Rect2i(149,84,27,16),Color.TRANSPARENT)
    back.fill_rect(Rect2i(63,84,28,17),Color.TRANSPARENT)
    jacket = D.cut(back,[Vector2(80,79),Vector2(158,79),Vector2(158,122),Vector2(138,128),Vector2(101,126),Vector2(77,115)],false)
    shoe = D.cut(back,[Vector2(55,155),Vector2(88,151),Vector2(98,160),Vector2(97,174),Vector2(76,201),Vector2(55,201)],false)
    legs = D.cut(back,[Vector2(100,125),Vector2(139,127),Vector2(167,141),Vector2(167,197),Vector2(112,197),Vector2(91,174),Vector2(91,151)],false)

func pose(c:Node2D,texture:Texture2D,pivot:Vector2,at:Vector2,a:=0.0,scale_x:=1.0):
    c.draw_set_transform_matrix(camera*Transform2D(a,Vector2(scale_x,1),0,at))
    c.draw_texture(texture,-pivot)

# Keep the knuckles and knob in a single piece while the barrel comes
# around. Only the shaft's projected length changes, never the grip width.
func hands(c:Node2D,p:Vector2,a:float,reach:float,turn:float):
    var axis := camera*Transform2D(a,p)
    for part in [Rect2(28,108,73,29),Rect2(101,108,35,29),Rect2(136,108,68,29)]:
        var pivot := Vector2(clampf(GRIP.x,part.position.x,part.end.x),GRIP.y)
        # As the barrel clears the back shoulder it is still broadside to
        # the camera. The shorter end by the knob rotates out of view first.
        var scale_x := 1.0
        if pivot.x < GRIP.x:
            scale_x = lerpf(.1,reach,smoothstep(.0,.39,turn))
        elif pivot.x > GRIP.x:
            scale_x = lerpf(1.06,reach,smoothstep(.0,.4,turn))
        c.draw_set_transform_matrix(axis*Transform2D(0,Vector2(scale_x,1),0,pivot-GRIP))
        c.draw_texture_rect_region(bat,Rect2(part.position-pivot,part.size),part)

func return_to_stance(c:Node2D,u:float):
    # The hands rise before the barrel rolls over the shoulder.
    var turn := smoothstep(.06,.88,u)
    var lift := smoothstep(0,.9,u)
    var p := Vector2(116,113).lerp(REST,lift)+Vector2(6,1)*sin(PI*u)
    var angle := 2.16*(1.0-smoothstep(0,1,u))
    if u<.46:
        pose(c,standing,BELT,BELT)
        pose(c,chest,Vector2(113,91),Vector2(114,110))
        pose(c,chest,Vector2(113,91),Vector2(119,103))
        pose(c,waist,BELT,BELT)
        pose(c,upright,BELT,BELT+Vector2(3*turn,0),.09*turn)
    else:
        pose(c,collar,BELT,BELT+Vector2(-2,1),-.09*(1-turn))
        pose(c,ready,BELT,BELT,-.09*(1-turn))
    var pivot := Vector2(106,105)
    var elbow := Vector2(90,107).lerp(pivot,turn)
    var wrist := p+Vector2(-4,8).rotated(angle*.35)
    var axis := wrist-elbow
    pose(c,ready_arm,pivot,elbow,axis.angle()+.22,axis.length()/27.66)
    pose(c,ready_grip,REST,p,angle)
    c.draw_set_transform(Vector2.ZERO)

func draw(c:Node2D,feet:Vector2,t:float,meeting:float,caught:float,swung:float,contact:bool)->bool:
    if contact:return false
    var lead := (meeting-swung)/.6
    var timed := absf(lead-.134)<.092
    var elapsed := (minf(t,meeting)-swung)/.6+maxf(0,t-meeting)
    var recovery := minf(elapsed-(lead+.32 if timed else .299),t-caught-.075)
    if recovery<0 or recovery>=.684:return false
    if recovery>=.406:
        camera = Transform2D(0,Vector2.ONE*2.4,0,feet-D.PLANT*2.4)
        return_to_stance(c,(recovery-.406)/.278)
        return true
    if recovery>=TURN:
        c.motion.recover(c,feet,(recovery-TURN)/(.406-TURN))
        return true
    camera = Transform2D(0,Vector2.ONE*2.4,0,feet-D.PLANT*2.4)
    var u := recovery/TURN
    var bend := sin(PI*u)
    var turn := smoothstep(.07,.79,u)
    var step := smoothstep(.03,.88,u)
    var shift := Vector2(6*bend,2*bend)
    var shoulder := Vector2(6,4)*(1-turn)+shift
    if u<.6:
        var hinge := Vector2(96,163)
        pose(c,shoe,hinge,hinge+Vector2(6,-2)*step,.85*step)
        pose(c,legs,Vector2(143,190),Vector2(143,190)+Vector2(-21,7)*step,.08*bend,1-.26*step)
    else:
        pose(c,plant,BELT,BELT+Vector2(4,-2)*(1-step),-.05*(1-step))
    if u>=.41:
        pose(c,waist,Vector2(111,123),Vector2(114,127),0,.91)
        pose(c,hem,Vector2(118,120),Vector2(114,121),0,1.05)
        pose(c,front,BELT,BELT+Vector2(4,0)*(1-turn),.07*bend,.71+.29*turn)
    if u>=.41 and u<.65:
        pose(c,side,Vector2(117,90),NECK+shoulder+Vector2(-6,4)*bend,.12*bend)
    elif u>=.65:
        pose(c,face,NECK,NECK+shoulder,.12*bend)
    var hands_u := smoothstep(0,.85,u)
    var palm := Vector2(90,92).lerp(GRIP,hands_u)+Vector2(-3,4)*bend
    var elbow := Vector2(94,107)+Vector2(7,-1)*(1-turn)
    var wrist := palm+Vector2(-9,-4)
    var axis := wrist-elbow
    if u>=.41:
        pose(c,sleeve,Vector2(91,107),elbow,axis.angle()-.51,clampf(axis.length()/17,.73,1.4))
    var angle := -.26*sin(PI*hands_u)+.18*smoothstep(.8,1,u)
    var reach := .34+.66*smoothstep(.47,.94,u)
    hands(c,palm,angle,reach,u)
    if u<.41:
        pose(c,jacket,BELT,BELT+Vector2(-4,0)*turn,.09*bend,1-.34*turn)
        pose(c,side,Vector2(117,90),NECK+shoulder+Vector2(-6,4)*bend,.12*bend)
    c.draw_set_transform(Vector2.ZERO)
    return true
