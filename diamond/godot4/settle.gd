extends RefCounted
const D = preload("res://delivery.gd")
const HIP := Vector2(110,118)
const KNEE := Vector2(84,142)
const HEEL := Vector2(60,126)
const PLANT := Vector2(124,195)
const NECK := Vector2(144,82)
const ARM := Vector2(125,100)
const START := .18
const END := 1.34

var head: Texture2D
var shirt: Texture2D
var chest: Texture2D
var arm: Texture2D
var shin: Texture2D
var shoe: Texture2D
var thigh: Texture2D
var fixed: Texture2D
var glove: Texture2D
var front: Texture2D
var left: Texture2D
var right: Texture2D
var cap: Texture2D

func _init(sheet:Image):
    var follow := sheet.get_region(Rect2i(2560,0,256,256))
    var release := sheet.get_region(Rect2i(2048,0,256,256))
    # The tucked jersey behind the swinging arm is occluded in cel 10.
    shirt = D.cut(release,[Vector2(102,81),Vector2(130,81),Vector2(130,111),
        Vector2(116,116),Vector2(101,111)],false)
    var ready := sheet.get_region(Rect2i(0,0,256,256))
    # The planted shoe stays fixed as the rear leg swings below the belt.
    fixed = D.cut(follow,[Vector2(103,116),Vector2(121,112),Vector2(129,124),
        Vector2(137,138),Vector2(139,201),Vector2(110,201),Vector2(110,139)],false)
    thigh = D.cut(follow,[Vector2(70,141),Vector2(85,131),Vector2(94,109),
        Vector2(122,116),Vector2(115,134),Vector2(91,155),Vector2(76,154)],false)
    shin = D.cut(follow,[Vector2(54,129),Vector2(60,120),Vector2(79,129),
        Vector2(87,140),Vector2(78,150)],false)
    shoe = D.cut(follow,[Vector2(37,139),Vector2(37,111),Vector2(62,111),
        Vector2(65,124),Vector2(56,131),Vector2(50,138)],false)
    head = D.cut(follow,[Vector2(135,51),Vector2(166,51),Vector2(166,90),
        Vector2(147,91),Vector2(133,76)],true)
    arm = D.cut(follow,[Vector2(116,102),Vector2(131,97),Vector2(144,123),
        Vector2(155,141),Vector2(154,153),Vector2(139,151),Vector2(136,135),
        Vector2(125,125)],false)
    chest = D.cut(follow,[Vector2(93,103),Vector2(126,72),Vector2(165,71),
        Vector2(160,110),Vector2(137,113),Vector2(132,106),Vector2(121,111),Vector2(119,121),Vector2(101,112)],false)
    cap = D.cut(ready,[Vector2(95,30),Vector2(128,30),Vector2(128,61),
        Vector2(112,68),Vector2(96,61)],true)
    front = D.cut(ready,[Vector2(60,25),Vector2(158,25),Vector2(158,115),
        Vector2(86,115),Vector2(86,138),Vector2(60,138)],false)
    left = D.cut(ready,[Vector2(96,108),Vector2(119,108),Vector2(113,133),
        Vector2(99,169),Vector2(99,192),Vector2(66,192),Vector2(87,131)],false)
    right = D.cut(ready,[Vector2(112,108),Vector2(131,108),Vector2(158,190),
        Vector2(115,190),Vector2(111,131)],false)
    glove = D.cut(ready,[Vector2(108,82),Vector2(119,70),Vector2(131,75),
        Vector2(138,94),Vector2(130,102),Vector2(109,94)],false)

static func knee(t:float)->Vector2:
    var step := smoothstep(.21,.64,t)
    return HIP+(KNEE-HIP).rotated(-.46*step)+Vector2(-11,0)*step

static func heel(t:float)->Vector2:
    var swing := smoothstep(START,.635,t)
    var reach := 1.0-.21*sin(PI*swing)-.045*swing
    return knee(t)+(HEEL-KNEE).rotated(-1.92*swing)*reach

static func turn(t:float)->float:
    return smoothstep(.245,.841,t)

static func step_offset(t:float,side:int)->Vector2:
    var progress := smoothstep(1.057,END,t) if side==0 else smoothstep(.77,1.057,t)
    return Vector2(-9 if side==0 else -15,8)*(1.0-progress)-Vector2(0,6*sin(PI*progress))

func draw(c:Node2D,t:float):
    var rise := turn(t)
    var foot := smoothstep(.23,.64,t)
    var bend := sin(PI*foot)
    var hip := HIP+Vector2(-7*rise,3*bend)
    var knee_pt := knee(t)
    var ankle := heel(t)
    var lean := -.73*rise
    var core := Transform2D(lean,hip)
    var neck := core*(NECK-HIP)
    var shoulder := core*(ARM-HIP)
    # Shift weight onto the left cleat, reset the other foot, then follow.
    var shift := Vector2(-9,8)*(1.0-smoothstep(.77,END,t))
    if t<.706:
        D.limb(c,shin,HEEL,KNEE,ankle,knee_pt)
        D.pose(c,shoe,HEEL,ankle,-.38*foot-.13*smoothstep(.585,.697,t))
        D.limb(c,thigh,HIP,KNEE,hip,knee_pt)
    if t<.757:
        D.pose(c,fixed,PLANT,PLANT,0.0)
    for side in [0,1]:
        if t>=(.706 if side==0 else .757):
            var root := Vector2(104 if side==0 else 122,111)
            var boot := Vector2(84 if side==0 else 139,187)
            var step_to := boot+step_offset(t,side)
            D.limb(c,left if side==0 else right,root,boot,root+shift,step_to)
    if t<.81:
        var square := smoothstep(.44,.79,t)
        var waist := hip+Vector2(2,-2)
        c.draw_set_transform(D.MOUND+(waist-D.PIVOT)*D.SCALE,.35*(1-square),
            Vector2(.61+.52*square,1.04)*D.SCALE)
        c.draw_texture(shirt,-Vector2(115,113))
        var tuck := smoothstep(.51,.814,t)
        D.pose(c,glove,Vector2(123,86),hip+Vector2(13+11*sin(PI*tuck),-23-3*tuck),-.75*(1-tuck))
        D.pose(c,chest,HIP,hip,lean)
        D.pose(c,arm,ARM,shoulder,lean+1.77*smoothstep(.235,.817,t))
    else:
        var pivot := Vector2(112,110)
        var open := smoothstep(.81,.995,t)
        c.draw_set_transform(D.MOUND+(pivot+shift-D.PIVOT)*D.SCALE,.09*(1-open),
            Vector2(.69+.31*open,1)*D.SCALE)
        c.draw_texture(front,-pivot)
    if t<.93:
        var settle := smoothstep(.76,.93,t)
        D.pose(c,head,NECK,neck.lerp(Vector2(112,62)+shift,settle),-.105*rise)
    else:
        D.pose(c,cap,D.PIVOT,D.PIVOT+shift,0)
    c.draw_set_transform(Vector2.ZERO)
