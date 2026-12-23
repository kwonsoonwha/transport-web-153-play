extends RefCounted
# Back of the pitcher's glove. The PixelLab drawing is already flexed, so
# skin the leather by the difference from its painted grip, pinning the cuff.
const Hand := preload("res://hand_rig.gd")
const N := 20
var hand := Hand.new()
var leather:Texture2D
var base := PackedVector2Array()
var uv := PackedVector2Array()
var points := PackedVector2Array()
var tint := PackedColorArray()
var tri := PackedInt32Array()
var painted := PackedVector3Array()
var along:Vector2
var across:Vector2
var last := Vector2.INF
var scale_y:float

func _init(texture:Texture2D,wrist:Vector2,tip:Vector2,thumb_side:float):
    leather=texture
    along=(tip-wrist).normalized()
    across=along.orthogonal()*thumb_side
    scale_y=17.0/(tip-wrist).length()
    hand.pose(.82,.82)
    for row in N:
        var h := row*2.0-6.0
        for d in 5:
            painted.append(hand.offset(d,7-(h-4)*scale_y))
        for col in N:
            var pos := along*h+across*(col*2.0-19.0)
            base.append(pos)
            uv.append((wrist+pos)/256.0)
            if row and col:
                var k := row*N+col
                tri.append_array(PackedInt32Array([k-N-1,k-N,k,k-N-1,k,k-1]))
    points.resize(N*N)
    tint.resize(N*N)

static func flex(t:float)->Vector2:
    # Squeeze the concealed grip, tuck into the chest, then fan the
    # fingers outward while the glove arm comes back to a fielding position.
    if t<0:
        return Vector2(.82,.82)-Vector2(.52,.45)*Vector2(
            sin(PI*smoothstep(-.86,-.696,t)),sin(PI*smoothstep(-.84,-.69,t)))
    var pull := smoothstep(0,.044,t)
    var open := smoothstep(.51,.938,t)
    var close := smoothstep(.986,1.319,t)
    return Vector2(.82+.16*pull-.88*open+.72*close,
        .82+.14*smoothstep(.008,.057,t)-.82*smoothstep(.559,1.005,t)+.68*smoothstep(1.035,1.338,t))

func pose(t:float):
    var drive := flex(t)
    if drive.is_equal_approx(last):return
    last=drive
    hand.pose(drive.x,drive.y)
    var delta := PackedVector3Array()
    delta.resize(5)
    for row in N:
        var h := row*2.0-6.0
        for d in 5:
            delta[d]=hand.offset(d,7-(h-4)*scale_y)-painted[row*5+d]
        for col in N:
            var x := col*2.0-19.0
            var channel := clampf((x+13.0)/4.0,0,3)
            var a := mini(2,int(channel))
            var off := delta[a].lerp(delta[a+1],channel-a).lerp(delta[4],smoothstep(-1,11,x))
            var k := row*N+col
            points[k]=base[k]+across*(off.x*.91)-along*(off.y*.94+.13*off.z)
            var light := 1.0-off.z*.018
            tint[k]=Color(light,light,light)

func draw(c:Node2D,t:float):
    pose(t)
    RenderingServer.canvas_item_add_triangle_array(c.get_canvas_item(),tri,points,
        tint,uv,PackedInt32Array(),PackedFloat32Array(),leather.get_rid())
