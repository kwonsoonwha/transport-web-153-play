extends RefCounted

# Original PixelLab cels, local pixel coordinates. Split once on load, never per frame.
var upper: Texture2D
var fore: Texture2D
var torso_a: Texture2D
var torso_b: Texture2D
var forearm: Texture2D
var cleat: Texture2D
var grip: Texture2D
var balance: Texture2D
var finish: Texture2D
var back_foot: Texture2D
var barrel: Texture2D
var knob: Texture2D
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
    torso_a = ImageTexture.create_from_image(first)
    torso_b = ImageTexture.create_from_image(end)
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

func deliver(canvas:Node2D,t:float):
    canvas.draw_set_transform(MOUND,0,Vector2.ONE*SCALE)
    canvas.draw_texture(torso_a if t<.052 else torso_b,-PIVOT)
    var joint := elbow_path(t)
    limb(canvas,upper,SHOULDER,ELBOW,shoulder_path(t),joint)
    limb(canvas,fore,ELBOW,FIST,joint,wrist_path(t))
    canvas.draw_set_transform(Vector2.ZERO)

func recover(canvas:Node2D,feet:Vector2,u:float):
    # The rear foot is off the dirt. Brake the barrel, then lift it with the wrists.
    var plant_knee := Vector2(106,158)
    var bend := smoothstep(.29,.97,u)
    canvas.draw_set_transform(feet+(plant_knee-PLANT)*2.4,-1.18*bend,Vector2.ONE*2.4)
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
    canvas.draw_texture(grip,-HANDLE)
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
