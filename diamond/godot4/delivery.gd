extends RefCounted

# Original PixelLab cels, local pixel coordinates. Split once on load, never per frame.
var upper: Texture2D
var fore: Texture2D
var torso_a: Texture2D
var torso_b: Texture2D
var forearm: Texture2D
var cleat: Texture2D
var fingers
var grip: Texture2D
var balance: Texture2D
var finish: Texture2D
var back_foot: Texture2D
var barrel: Texture2D
var knob: Texture2D
var lead_a: Texture2D
var lead_b: Texture2D
var trail_a: Texture2D
var trail_b: Texture2D
var trail_sock: Texture2D
var trail_boot: Texture2D
const PitchGlove = preload("res://pitch_glove.gd")
const CUFF := Vector2(150,107)
var off_glove: PitchGlove
const HIP := Vector2(110,119)
const KNEE := Vector2(82,145)
const ANKLE := Vector2(61,123)
const LEAN := .284
const STRIDE := .284
const MOUND := Vector2(640,284)
const PIVOT := Vector2(118,196)
const SCALE := .82
const RELEASE := Vector2(62,32)
const SHOULDER := Vector2(106,76)
const ELBOW := Vector2(94,61)
const FIST := Vector2(71,44)
const HANDLE := Vector2(114,119)
const PLANT := Vector2(116,196)
const HANDOFF := .104

static func cut(src:Image, points:PackedVector2Array, erase:bool) -> Texture2D:
    var part := Image.create(256,256,false,Image.FORMAT_RGBA8)
    var area := Rect2i(points[0],Vector2i.ONE)
    for pt in points: area = area.expand(Vector2i(pt))
    for y in range(area.position.y,area.end.y):
        for x in range(area.position.x,area.end.x):
            if Geometry2D.is_point_in_polygon(Vector2(x+.5,y+.5),points):
                part.set_pixel(x,y,src.get_pixel(x,y))
                if erase: src.set_pixel(x,y,Color.TRANSPARENT)
    return ImageTexture.create_from_image(part)

func _init(p:Image,m:Image,bat:Image):
    var first := p.get_region(Rect2i(8*256,0,256,256))
    var end := p.get_region(Rect2i(9*256,0,256,256))
    # Two dark rows from the painted ball sit outside the cleared region.
    first.fill_rect(Rect2i(58,37,7,2),Color.TRANSPARENT)
    fore = cut(first,[Vector2(58,34),Vector2(76,34),Vector2(103,57),Vector2(91,69),Vector2(60,51)],false)
    upper = cut(first,[Vector2(87,63),Vector2(98,53),Vector2(115,69),Vector2(111,84),Vector2(101,84)],false)
    # Preserve the red shoulder cap beneath the moving compression sleeve.
    for y in range(88):
        for x in range(115):
            if y<69 or x<92 or (y<84 and Vector2(x-109,y-84).length()>14.0):
                first.set_pixel(x,y,Color.TRANSPARENT)
            elif x<112 and y>=69 and first.get_pixel(x,y).a>.5:
                first.set_pixel(x,y,first.get_pixel(x,89))
    for y in range(102,154):
        for x in range(126,171):
            if y>114-(x-128)*.45 and (y<126 or x>133):
                end.set_pixel(x,y,Color.TRANSPARENT)
    # Keep the lead cleat in its original coordinates. The overlap under
    # the belt and inside the knee hides the seams as the hips turn.
    lead_a = cut(first,[Vector2(108,135),Vector2(128,124),Vector2(153,138),Vector2(153,206),Vector2(110,206)],false)
    lead_b = cut(end,[Vector2(106,131),Vector2(128,120),Vector2(139,136),Vector2(139,206),Vector2(110,206)],false)
    trail_a = cut(first,[Vector2(75,148),Vector2(93,109),Vector2(135,124),Vector2(131,130),Vector2(111,141),Vector2(98,164),Vector2(88,163),Vector2(79,157)],false)
    trail_b = cut(end,[Vector2(69,144),Vector2(93,112),Vector2(103,101),Vector2(130,117),Vector2(128,125),Vector2(109,135),Vector2(87,155),Vector2(73,154)],false)
    trail_sock = cut(end,[Vector2(58,121),Vector2(66,122),Vector2(82,127),Vector2(81,140),Vector2(73,145),Vector2(60,132)],false)
    trail_boot = cut(end,[Vector2(44,137),Vector2(44,123),Vector2(56,113),Vector2(67,114),Vector2(68,126),Vector2(62,130),Vector2(57,141)],false)
    var skin := cut(first,[Vector2(150,102),Vector2(164,111),Vector2(161,133),Vector2(137,130),Vector2(135,119),Vector2(143,110)],true)
    off_glove = PitchGlove.new(skin,CUFF,Vector2(146,128),1.0)
    torso_a = cut(first,[Vector2(88,32),Vector2(174,32),Vector2(174,130),Vector2(137,130),Vector2(100,116),Vector2(90,111)],false)
    torso_b = cut(end,[Vector2(94,42),Vector2(168,42),Vector2(168,113),Vector2(133,123),Vector2(112,123),Vector2(98,106)],false)
    # Both gloves and the bat share one transform, including the knob.
    var body := m.get_region(Rect2i(8*256,0,256,256))
    var standing := m.get_region(Rect2i(3*256,0,256,256))
    var belt := m.get_region(Rect2i(4*256,0,256,256))
    forearm = cut(standing,[Vector2(84,99),Vector2(94,99),Vector2(108,103),Vector2(108,114),Vector2(84,114)],false)
    cleat = cut(body,[Vector2(64,140),Vector2(94,140),Vector2(108,156),Vector2(110,173),Vector2(65,176)],true)
    grip = cut(body,[Vector2(30,93),Vector2(82,105),Vector2(100,111),Vector2(114,112),Vector2(121,109),Vector2(131,113),Vector2(198,122),Vector2(197,145),Vector2(131,129),Vector2(120,129),Vector2(97,124),Vector2(29,108)],true)
    # The belt is occluded in the balance cel. Reuse the adjacent upright cel
    # under the wrists, retaining both uniform outlines as the handle rises.
    for y in range(112,130):
        for x in range(96,131):
            if y>=118 or body.get_pixel(x,y).a<.5:
                body.set_pixel(x,y,belt.get_pixel(x,y))
    for y in range(109,139):
        for x in range(32,196):
            if (x<96 and y<=125) or (x>130 and y>=114):
                body.set_pixel(x,y,Color.TRANSPARENT)
    balance = ImageTexture.create_from_image(body)
    var back := bat.get_region(Rect2i(8*256,0,256,256))
    # The bat runs behind the shoulders in the finish cel. Keep the two visible
    # ends on the same shaft and rotate behind the jersey, not over the face.
    # Extend the originally occluded section under the shoulder from the same
    # wood grain. It stays behind the sleeve at every angle of the follow-through.
    var wood := Image.create(256,256,false,Image.FORMAT_RGBA8)
    wood.blit_rect(back,Rect2i(149,85,25,13),Vector2i(149,85))
    wood.blit_rect(back,Rect2i(149,85,14,13),Vector2i(135,85))
    barrel = ImageTexture.create_from_image(wood)
    back.fill_rect(Rect2i(149,85,25,13),Color.TRANSPARENT)
    knob = cut(back,[Vector2(60,82),Vector2(92,82),Vector2(89,102),Vector2(103,113),Vector2(81,121),Vector2(62,107)],true)
    back_foot = cut(back,[Vector2(48,127),Vector2(94,127),Vector2(112,141),Vector2(92,160),Vector2(82,203),Vector2(47,203)],true)
    finish = ImageTexture.create_from_image(back)

static func shoulder_path(t:float) -> Vector2:
    var u := smoothstep(0,HANDOFF,t)
    return SHOULDER.lerp(Vector2(131,105),u)

static func elbow_path(t:float) -> Vector2:
    var u := smoothstep(0,HANDOFF,t)
    return ELBOW.lerp(Vector2(144,126),u)+Vector2(-15,6)*sin(PI*u)

static func wrist_path(t:float) -> Vector2:
    var u := smoothstep(0,HANDOFF,t)
    return FIST.lerp(Vector2(157,143),u)+Vector2(-20,21)*sin(PI*u)

static func limb(canvas:Node2D,tex:Texture2D,base:Vector2,tip:Vector2,start:Vector2,end:Vector2):
    var local := tip-base
    var axis := end-start
    var length_scale := clampf(axis.length()/local.length(),.65,1.32)
    var trans := Transform2D(axis.angle(),MOUND+(start-PIVOT)*SCALE)
    trans *= Transform2D(0,Vector2(length_scale,1)*SCALE,0,Vector2.ZERO)
    trans *= Transform2D(-local.angle(),Vector2.ZERO)
    canvas.draw_set_transform_matrix(trans)
    canvas.draw_texture(tex,-base)

# All joints are in the original 256 px pitch cel. The knee rises before
# the shoe swings out from behind it. Preserve foreshortening at release.
static func hip_turn(t:float) -> float:
    return smoothstep(0,HANDOFF*.91,t)

static func knee_path(t:float) -> Vector2:
    return HIP+(KNEE-HIP).rotated(STRIDE*(hip_turn(t)-1.0))

static func ankle_path(t:float) -> Vector2:
    var swing := smoothstep(.005,HANDOFF,t)
    var reach := lerpf(.345,1.0,smoothstep(.0,.84,swing))
    return knee_path(t)+(ANKLE-KNEE).rotated(-1.51*(1.0-swing))*reach

static func pose(canvas:Node2D,tex:Texture2D,pivot:Vector2,at:Vector2,angle:float):
    canvas.draw_set_transform(MOUND+(at-PIVOT)*SCALE,angle,Vector2.ONE*SCALE)
    canvas.draw_texture(tex,-pivot)

func deliver(canvas:Node2D,t:float):
    var hip := hip_turn(t)
    var knee := knee_path(t)
    var ankle := ankle_path(t)
    var boot := smoothstep(.009,HANDOFF,t)
    # The glove tucks behind the rotating chest before the jersey changes.
    var tuck := smoothstep(.0,.061,t)
    var wrist := Vector2(148,117)-Vector2(27,17)*tuck+(CUFF-Vector2(148,117)).rotated(-.48*tuck)
    canvas.draw_set_transform(MOUND+(wrist-PIVOT)*SCALE,-.48*tuck,Vector2.ONE*SCALE)
    off_glove.draw(canvas,t)
    pose(canvas,lead_a if hip<.45 else lead_b,PIVOT,PIVOT,0)
    limb(canvas,trail_sock,ANKLE,KNEE,ankle,knee)
    pose(canvas,trail_boot,ANKLE,ankle,-.56*(1.0-boot))
    if hip<.45:
        pose(canvas,trail_a,HIP,HIP,STRIDE*hip)
    else:
        pose(canvas,trail_b,HIP,HIP,STRIDE*(hip-1.0))
    # Change the jersey drawing only once the silhouettes are aligned.
    var lean := smoothstep(0,HANDOFF,t)
    if lean<.5:
        pose(canvas,torso_a,HIP,HIP,LEAN*lean)
    else:
        pose(canvas,torso_b,HIP,HIP,LEAN*(lean-1.0))
    var joint := elbow_path(t)
    limb(canvas,upper,SHOULDER,ELBOW,shoulder_path(t),joint)
    limb(canvas,fore,ELBOW,FIST,joint,wrist_path(t))
    canvas.draw_set_transform(Vector2.ZERO)

# Scale along the painted handle, preserving the vertical cut at x=99.
# A horizontal-only scale kinks the knob when it is nearly end-on.
static func handle_projection(land:float)->Transform2D:
    var length := 1.0-.86*land
    var slope := 15.0/67.0
    return Transform2D(Vector2(length,(length-1.0)*slope),Vector2.DOWN,Vector2.ZERO)

func recover(canvas:Node2D,feet:Vector2,u:float):
    # The rear foot is off the dirt. Brake the barrel, then lift it with the wrists.
    var plant_knee := Vector2(106,158)
    var bend := smoothstep(.29,.97,u)
    var land := smoothstep(.69,1,u)
    canvas.draw_set_transform(feet+(plant_knee-PLANT+Vector2(3,-1)*land)*2.4,-1.18*bend-.35*land,Vector2.ONE*2.4)
    canvas.draw_texture(cleat,-plant_knee)
    canvas.draw_set_transform(feet,0,Vector2.ONE*2.4)
    canvas.draw_texture(balance,-PLANT)
    var brake := smoothstep(0,.42,u)
    var up := smoothstep(.35,1,u)
    var center := HANDLE+Vector2(2*up,3*brake-9*up)
    var angle := .092*brake-.78*up
    var elbow := Vector2(89,103)
    var wrist := center+Vector2(-8,-1).rotated(angle)
    var axis := wrist-elbow
    canvas.draw_set_transform(feet+(elbow-PLANT)*2.4,axis.angle()-.32,Vector2(2.4*axis.length()/17,2.4))
    canvas.draw_texture(forearm,Vector2(-89,-104))
    canvas.draw_set_transform(feet+(center-PLANT)*2.4,angle,Vector2.ONE*2.4)
    # The long handle in miss 8 turns towards the lens before it comes
    # up. Project the wood along the shaft while the fingers wrap around it.
    var split := Vector2(99,116)
    var joint := feet+(center-PLANT+(split-HANDLE).rotated(angle))*2.4
    var barrel := Rect2(99,80,112,75)
    var pivot:=Transform2D(angle,Vector2.ONE*2.4,0,feet+(center-PLANT)*2.4)
    fingers.draw(canvas,grip,8,pivot*Transform2D(0,-HANDLE),barrel)
    var knob := Rect2(25,82,74,55)
    var root := Transform2D(angle,Vector2.ONE*2.4,0,joint)
    canvas.draw_set_transform_matrix(root*handle_projection(land))
    canvas.draw_texture_rect_region(grip,Rect2(knob.position-split,knob.size),knob)
    canvas.draw_set_transform(Vector2.ZERO)

func reset_after_contact(canvas:Node2D,feet:Vector2,u:float):
    # Watch the ball first. Bring the trailing foot under the hips as
    # the bat rises clear of the catcher.
    var lift := smoothstep(0,.94,u)
    var step_in := smoothstep(.11,1,u)
    var foot_hinge := Vector2(100,136)
    canvas.draw_set_transform(feet+(foot_hinge-PLANT-Vector2(0,7*step_in+3*sin(PI*step_in)))*2.4,-.50*step_in,Vector2.ONE*2.4)
    canvas.draw_texture(back_foot,-foot_hinge)
    var pivot := Vector2(118,91)
    canvas.draw_set_transform(feet+(pivot-PLANT+Vector2(2,4)*lift)*2.4,-.45*lift,Vector2.ONE*2.4)
    canvas.draw_texture(knob,-pivot)
    canvas.draw_texture(barrel,-pivot)
    canvas.draw_set_transform(feet,0,Vector2.ONE*2.4)
    canvas.draw_texture(finish,-PLANT)
    canvas.draw_set_transform(Vector2.ZERO)
