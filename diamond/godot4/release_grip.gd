extends RefCounted
const Delivery = preload("res://delivery.gd")

# A single grip follows the same forearm transform as the delivery rig.
# All segments are sampled from the bent fingers in PixelLab pitch cel 8.
var pad:Texture2D
var joint:Texture2D
var thumb:Texture2D

func _init(pitch:Image):
    var cel := pitch.get_region(Rect2i(8*256,0,256,256))
    pad = Delivery.cut(cel,[Vector2(65,41),Vector2(65,39),Vector2(67,37),
        Vector2(70,37),Vector2(70,39),Vector2(68,42),Vector2(66,42)],false)
    joint = Delivery.cut(cel,[Vector2(63,46),Vector2(63,41),Vector2(65,40),
        Vector2(67,40),Vector2(67,46)],false)
    thumb = Delivery.cut(cel,[Vector2(63,43),Vector2(67,43),Vector2(68,47),
        Vector2(65,48),Vector2(63,46)],false)

static func hand_basis(time:float) -> Transform2D:
    var elbow := Delivery.elbow_path(time)
    var local := Delivery.FIST-Delivery.ELBOW
    var axis := Delivery.wrist_path(time)-elbow
    var length_scale := clampf(axis.length()/local.length(),.65,1.32)
    var basis := Transform2D(axis.angle(),Delivery.MOUND+(elbow-Delivery.PIVOT)*Delivery.SCALE)
    basis *= Transform2D(0,Vector2(length_scale,1)*Delivery.SCALE,0,Vector2.ZERO)
    basis *= Transform2D(-local.angle(),Vector2.ZERO)
    return basis.translated_local(-Delivery.ELBOW)

static func segment(canvas:Node2D,basis:Transform2D,tex:Texture2D,start:Vector2,end:Vector2,
        pivot:Vector2,tip:Vector2):
    var axis := end-start
    var src := tip-pivot
    var part := Transform2D(axis.angle(),Vector2(axis.length()/src.length(),1),0,start)
    canvas.draw_set_transform_matrix(basis*part*Transform2D(-src.angle(),Vector2.ZERO))
    canvas.draw_texture(tex,-pivot)

func finger(canvas:Node2D,basis:Transform2D,base:Vector2,angle:float,bend:float):
    var knuckle := base+Vector2.from_angle(angle)*5
    var end := knuckle+Vector2.from_angle(angle+bend)*4
    segment(canvas,basis,joint,base,knuckle,Vector2(65,45.5),Vector2(65,41))
    segment(canvas,basis,pad,knuckle,end,Vector2(66.5,41),Vector2(69,37.5))

func draw(canvas:Node2D,time:float):
    var basis := hand_basis(maxf(time,0))
    # Fingers roll off the seam in succession, then flex towards the palm.
    var tuck := smoothstep(.032,.082,time)
    var first := smoothstep(-.004,.018,time)
    var second := smoothstep(0,.024,time)
    finger(canvas,basis,Vector2(71,39),-2.08+.34*first+1.80*tuck,-.38+.43*first+1.25*tuck)
    finger(canvas,basis,Vector2(67.5,41),-2.05-.24*second-1.30*tuck,.24-.32*second-1.58*tuck)
    var free := smoothstep(-.008,.012,time)
    var root := Vector2(66,43)
    var tip := root+Vector2.from_angle(-2.20-.53*free-1.33*tuck)*6.6
    segment(canvas,basis,thumb,root,tip,Vector2(65,43),Vector2(65,47))
    canvas.draw_set_transform(Vector2.ZERO)
