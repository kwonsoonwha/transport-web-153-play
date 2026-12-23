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
var sleeve:Texture2D
var camera:Transform2D
var ready:Texture2D
var near_leg:Texture2D
var ready_grip:Texture2D
var stride:Texture2D
var ready_arm:Texture2D
var stare:Texture2D
var glance:Texture2D
var profile:Texture2D
var far_arm:Texture2D
var far_sleeve:Texture2D
var collar:Texture2D
var chest:Texture2D
const REST := Vector2(137,91)

func _init(contact:Image,miss:Image):
    # Keep both gloves, handle, barrel and end cap in a single local frame.
    var stance := contact.get_region(Rect2i(0,0,256,256))
    ready_grip = D.cut(stance,[Vector2(33,29),Vector2(53,29),Vector2(94,61),Vector2(116,75),Vector2(128,81),Vector2(133,81),Vector2(153,91),Vector2(165,93),Vector2(164,108),Vector2(149,106),Vector2(147,100),Vector2(137,104),Vector2(134,98),Vector2(127,92),Vector2(118,84),Vector2(32,47)],true)
    ready_arm = D.cut(stance,[Vector2(99,101),Vector2(109,96),Vector2(124,100),Vector2(134,95),Vector2(139,104),Vector2(134,110),Vector2(113,115),Vector2(103,110)],true)
    # Release the painted bat in cel 6 before it reaches the plate. Extend
    # the helmet and uniform behind the wood from the adjoining scanlines.
    var step_in:=contact.get_region(Rect2i(6*256,0,256,256))
    var shoulder:=contact.get_region(Rect2i(8*256,0,256,256))
    for x in range(39,129):
        var y0:=roundi(56+(x-42)*.567)
        var width:=9 if x<83 else 7 if x<106 else 6
        for y in range(y0-width,y0+width+1):
            var src_y:=y0-width-1 if y<84 else y0+width+1
            var fill:=Color.TRANSPARENT if x<93 else step_in.get_pixel(x,src_y)
            if x>=92 and x<114 and y>=81:
                fill=shoulder.get_pixel(245-x,y-1)
            step_in.set_pixel(x,y,fill)
    step_in.fill_rect(Rect2i(91,80,6,15),Color.TRANSPARENT)
    step_in.fill_rect(Rect2i(128,98,32,17),Color.TRANSPARENT)
    step_in.fill_rect(Rect2i(133,114,27,11),Color.TRANSPARENT)
    stride=ImageTexture.create_from_image(step_in)
    var load_cel := contact.get_region(Rect2i(4*256,0,256,256))
    far_sleeve = D.cut(load_cel,[Vector2(122,89),Vector2(133,85),Vector2(140,85),Vector2(153,97),Vector2(151,108),Vector2(134,104),Vector2(131,98)],false)
    far_arm = D.cut(load_cel,[Vector2(132,101),Vector2(149,100),Vector2(154,105),Vector2(152,118),Vector2(137,116),Vector2(132,110)],false)
    stance.fill_rect(Rect2i(130,89,35,28),Color.TRANSPARENT)
    stance.fill_rect(Rect2i(134,81,55,9),Color.TRANSPARENT)
    profile = D.cut(stance,[Vector2(90,27),Vector2(158,27),Vector2(158,79),Vector2(133,84),Vector2(108,73),Vector2(90,72)],true)
    var straight := miss.get_region(Rect2i(3*256,0,256,256))
    var balance := miss.get_region(Rect2i(8*256,0,256,256))
    stare = D.cut(balance,[Vector2(90,30),Vector2(154,30),Vector2(154,78),Vector2(132,78),Vector2(125,88),Vector2(114,86),Vector2(103,79),Vector2(90,77)],false)
    glance = D.cut(straight,[Vector2(92,28),Vector2(150,28),Vector2(150,71),Vector2(130,75),Vector2(121,82),Vector2(105,73),Vector2(92,70)],false)
    collar = D.cut(straight,[Vector2(104,69),Vector2(123,72),Vector2(133,83),Vector2(133,99),Vector2(104,98)],false)
    chest = D.cut(straight,[Vector2(100,82),Vector2(127,85),Vector2(128,99),Vector2(99,99)],false)
    # The near sleeve is now free to rotate beneath the hands. Restore the
    # shirt behind the elbow using the undisturbed fabric just below it.
    var cloth := straight.get_region(Rect2i(96,82,23,15))
    for y in range(94,116):
        for x in range(98,129):
            if stance.get_pixel(x,y).a<.5:
                stance.set_pixel(x,y,cloth.get_pixel(clampi(x-100,0,22),clampi(115-y,0,14)))
    near_leg = D.cut(stance,[Vector2(81,147),Vector2(127,147),Vector2(128,157),
        Vector2(120,168),Vector2(111,179),Vector2(112,183),Vector2(121,190),
        Vector2(124,202),Vector2(81,202)],true)
    ready = ImageTexture.create_from_image(stance)
    var back := contact.get_region(Rect2i(8*256,0,256,256))
    var arm := miss.get_region(Rect2i(7*256,0,256,256))
    hem = D.cut(back,[Vector2(104,108),Vector2(132,108),Vector2(132,124),Vector2(104,124)],false)
    var belt := miss.get_region(Rect2i(4*256,0,256,256))
    waist = D.cut(belt,[Vector2(95,106),Vector2(128,106),Vector2(128,132),Vector2(95,132)],false)
    var head := contact.get_region(Rect2i(6*256,0,256,256))
    side = D.cut(head,[Vector2(90,38),Vector2(155,38),Vector2(155,92),Vector2(121,92),Vector2(92,80)],false)
    face = D.cut(arm,[Vector2(90,34),Vector2(151,34),Vector2(151,81),Vector2(131,90),Vector2(125,92),Vector2(109,81),Vector2(90,77)],false)
    plant = D.cut(arm,[Vector2(53,132),Vector2(140,132),Vector2(140,204),Vector2(50,204)],false)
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

# One original PixelLab bat with both hands attached. The knob stays one
# hand-width beyond the bottom hand. Rotate the barrel about the grip,
# taking it up and over the lead shoulder before the body unwinds.
const TIP:=Vector2(47,43)
const KNOB:=Vector2(154,100)
const WRAP:=Vector2(85,89)
const REST_ANGLE:=-2.6516353

# Looking from behind home plate, the end cap drops toward the camera
# and foreshortens before emerging on the opposite side of the jersey.
static func drive_bat(u:float)->Transform2D:
    var angle:=lerpf(-2.62,-5.14,u*u)
    return bat_frame(Vector2(135,111)+Vector2(2,1)*sin(PI*u),angle,.98-.56*smoothstep(0,.86,u))

func drive(c:Node2D,feet:Vector2,u:float):
    camera=Transform2D(0,Vector2.ONE*2.4,0,feet-D.PLANT*2.4)
    pose(c,stride,D.PLANT,D.PLANT)
    hands(c,drive_bat(u))

static func finish_bat(since:float)->Transform2D:
    var u:=clampf((since-.055)/.164,0,1)
    var turn:=u*(1.0+u*(1.0-u))
    var center:=Vector2(89,93).lerp(WRAP,turn)-Vector2(3,7)*sin(PI*turn)
    var angle:=lerpf(-.085,-2.64,turn)
    var reach:=.84+.085*turn-.18*sin(PI*turn)
    return bat_frame(center,angle,reach)

static func bat_frame(center:Vector2,theta:float,reach:float)->Transform2D:
    var orient:=Transform2D(theta,Vector2(reach,1),0,center)
    return orient*Transform2D(-REST_ANGLE,Vector2.ZERO)*Transform2D(0,-REST)

static func turn_bat(u:float)->Transform2D:
    var v:=smoothstep(0,1,u)
    var center:=WRAP.lerp(GRIP,v)+Vector2(-5,4)*sin(PI*v)
    return bat_frame(center,-2.64-.42*v,.925-.07*sin(PI*v))

static func balance_bat(u:float)->Transform2D:
    var v:=smoothstep(0,1,u)
    var center:=GRIP.lerp(Vector2(116,113),v)+Vector2(2,4)*sin(PI*v)
    return bat_frame(center,-3.06+.65*v,.925+.025*v)

func hands(c:Node2D,frame:Transform2D):
    c.fingers.draw(c,ready_grip,0,camera*frame,Rect2(0,0,256,256))

# Bend the knees over planted cleats. The heel, knee, pelvis and shoulder
# travel independently, with a shared edge between adjacent uniform panels.
static func support(u:float,y:float)->Vector2:
    var leg := 1.0-smoothstep(.015,.81,u)
    var hips := 1.0-smoothstep(.09,.92,u)
    var shoulder := 1.0-smoothstep(.19,.86,u)
    var knee := Vector2(-9,-2)*leg
    var belt := Vector2(1,-6)*hips
    var top := Vector2(-3,-1)*shoulder
    if y>=156: return knee*clampf((179-y)/23,0,1)
    if y>=127: return belt.lerp(knee,(y-127)/29)
    return top.lerp(belt,clampf((y-94)/33,0,1))

# The arriving toe leads the heel. Only after that cleat settles does
# the other foot lift and step back into its original batter's-box mark.
static func leg_point(u:float,pt:Vector2,near_side:bool)->Vector2:
    if pt.y<=156: return pt+support(u,pt.y)
    var a := smoothstep(0,.32,u)
    var b := smoothstep(.32,.80,u)
    var toe := Vector2(119,196)
    var shoe := toe+(pt-toe).rotated(.36*(1-a))+Vector2(-9,-1)*(1-a)
    if not near_side:
        shoe=pt+Vector2(-8,7)*(1-b)-Vector2(0,4*sin(PI*b))
    return (pt+support(u,156)).lerp(shoe,clampf((pt.y-156)/23,0,1))

func pivot_body(c:Node2D,u:float):
    var rows := [65,94,127,147,156,179,202]
    c.draw_set_transform_matrix(camera)
    for near_side in [false,true]:
        for j in range(3 if near_side else 0,rows.size()-1):
            var y:float = rows[j]
            var end:float = rows[j+1]
            var orig := PackedVector2Array([Vector2(73,y),Vector2(166,y),Vector2(166,end),Vector2(73,end)])
            var pts := PackedVector2Array()
            var uv := PackedVector2Array()
            for pt in orig:
                pts.append(leg_point(u,pt,near_side))
                uv.append(pt/256)
            c.draw_colored_polygon(pts,Color.WHITE,uv,near_leg if near_side else ready)

func return_to_stance(c:Node2D,u:float):
    var turn := smoothstep(.06,.88,u)
    var lift := smoothstep(0,.9,u)
    var p := Vector2(116,113).lerp(REST,lift)+Vector2(6,1)*sin(PI*u)
    var angle := (-2.41-REST_ANGLE)*(1.0-smoothstep(0,1,u))
    var lean := support(u,94)
    var neck := Vector2(118,79)+lean
    var look := smoothstep(.12,.8,u)
    var nod := -.09*sin(PI*look)
    var pivot := Vector2(106,105)
    var elbow := Vector2(95,103).lerp(pivot,turn)
    var wrist := p+Vector2(-4,8).rotated(angle*.35)
    var axis := wrist-elbow
    # The far elbow follows the shoulder behind the jersey. Keep the
    # forearm attached to the back glove during the change of facing.
    var rear := p+Vector2(2,6).rotated(angle)
    var far_elbow := Vector2(134+10*turn,108)
    var far_axis := far_elbow-rear
    pose(c,far_sleeve,Vector2(142,102),far_elbow+Vector2(0,-4),.28*(1-turn))
    pose(c,far_arm,Vector2(143,107),far_elbow,far_axis.angle(),clampf(far_axis.length()/12,.9,1.75))
    pivot_body(c,u)
    pose(c,collar,Vector2(118,79),neck)
    pose(c,chest,Vector2(113,91),neck+Vector2(-4+9*turn,17),-.07*turn,1.0-.65*turn)
    # Turn the head as the barrel passes the eye, separately from the hips.
    var eye := Vector2(118,60)+Vector2(2,-3)*look+Vector2(0,4)*(1.0-smoothstep(.0,.40,u))
    if u<.215:
        pose(c,stare,Vector2(118,64),eye,nod)
    elif u<.52:
        pose(c,glance,Vector2(118,56),eye,nod)
    else:
        pose(c,profile,Vector2(120,57),eye,nod)
    pose(c,ready_arm,pivot,elbow,axis.angle()+.22,axis.length()/27.66)
    hands(c,bat_frame(p,REST_ANGLE+angle,.95+.05*lift))

func draw(c:Node2D,feet:Vector2,since:float,recovery:float):
    camera=Transform2D(0,Vector2.ONE*2.4,0,feet-D.PLANT*2.4)
    if recovery<0:
        var frame:=finish_bat(since)
        var arm:=frame*REST
        var pivot:=Vector2(95,106)
        var axis:=arm-pivot
        pose(c,sleeve,Vector2(91,107),pivot,axis.angle()-.51,axis.length()/17)
        hands(c,frame)
        pose(c,c.motion.back_foot,D.PLANT,D.PLANT)
        pose(c,c.motion.finish,D.PLANT,D.PLANT)
        c.draw_set_transform(Vector2.ZERO)
        return
    if recovery>=.406:
        return_to_stance(c,(recovery-.406)/.278)
        return
    if recovery>=TURN:
        var v:=(recovery-TURN)/(.406-TURN)
        var frame:=balance_bat(v)
        var rear:=frame*REST+Vector2(3,0)
        var bridge:=Vector2(134,111)-rear
        pose(c,far_arm,Vector2(143,107),rear+bridge*.5,bridge.angle(),maxf(1.0,bridge.length()/14))
        c.motion.recover(c,feet,v,frame*REST)
        hands(c,frame)
        return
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
    var frame:=turn_bat(u)
    var palm:=frame*REST
    var elbow := Vector2(94,107)+Vector2(7,-1)*(1-turn)
    var wrist := palm+Vector2(-9,-4)
    var axis := wrist-elbow
    if u>=.41:
        pose(c,sleeve,Vector2(91,107),elbow,axis.angle()-.51,clampf(axis.length()/17,.73,1.4))
    hands(c,frame)
    if u<.41:
        pose(c,jacket,BELT,BELT+Vector2(-4,0)*turn,.09*bend,1-.34*turn)
        pose(c,side,Vector2(117,90),NECK+shoulder+Vector2(-6,4)*bend,.12*bend)
    c.draw_set_transform(Vector2.ZERO)
