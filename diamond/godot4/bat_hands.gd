extends RefCounted
# Coordinates in the PixelLab contact strip, followed by miss cels 7 and 8.
# The two palm centres are registered separately in every visible pose.
const PAIRS := [
    Vector4(132.5,87.8,143,94), Vector4(133,91,143,97),
    Vector4(127.5,94,135.7,101),Vector4(119,94.8,127,100),
    Vector4(113.5,95,119.5,102),Vector4(114.5,97.5,120,105),
    Vector4(131,107,140.5,114),Vector4(114,123,128,123),
    Vector4(108,117,122,120)]
const LENGTH := [Vector3(3.3,2.8,2.4),Vector3(4.1,3.3,2.6),Vector3(4.2,3.5,2.7),
    Vector3(3.8,3.1,2.6),Vector3(4.6,3.2,0)]
const TIP := [0.0,.04,.115,.22,.31]
var pos := PackedVector2Array()
var uv := PackedVector2Array()
var color := PackedColorArray()
var tris := PackedInt32Array()
var bones := PackedVector3Array()
var rest := PackedVector3Array()
var angles := PackedFloat32Array()
var cloth:Texture2D
var active := false
var anchor := Vector2.ZERO
var cache := -1
var x_axis := Vector2.RIGHT
var roots := [Vector2.ZERO,Vector2.ZERO]
var region:Rect2
var pitch_time := 0.0
var rest_time := 0.0
var texture_size := Vector2.ONE
var sheet_offset := Vector2.ZERO
var skin_points := PackedVector2Array()
var tones := PackedFloat32Array()

func _init():
    bones.resize(38)
    angles.resize(28)
    for i in 2:
        curl(i,.5)
    rest=bones.duplicate()

# Hinge rotations accumulate from knuckle to fingertip. Flexion is towards
# the bat, so the distal joints can turn behind it without pulling the palm.
func curl(side:int,drive:float):
    for f in 5:
        var thumb:=f==4
        var k:=side*19+f*4
        var u:=clampf((drive-TIP[f])/(1.0-TIP[f]),0,1)
        var base:=Vector3((f-1.5)*2.38,-4.4+absf(f-1.6)*.44,0)
        if thumb:base=Vector3(5.0,2.7,0)
        bones[k]=base
        var tangent:=Vector3(-.88,-.475,0).normalized() if thumb else Vector3((1.4-f)*.085,1,0).normalized()
        var a:=-.42
        for j in (2 if thumb else 3):
            var flex:=lerpf(.14,.65,u) if j==0 else lerpf(.23,1.29,u) if j==1 else lerpf(.22,.87,u)
            if thumb:flex*=.79
            angles[side*14+f*3+j]=flex
            a+=flex
            bones[k+j+1]=bones[k+j]+(tangent*cos(a)+Vector3.BACK*sin(a))*LENGTH[f][j]

func aim(side:int)->float:
    var time:=pitch_time-side*.061
    if pitch_time<=-.86:
        # Settle one hand at a time while waiting for the pitcher.
        var wait:=fposmod(rest_time+side*.54,3.6)
        return .52-.36*sin(PI*smoothstep(.05,.67,wait))+.43*sin(PI*smoothstep(.66,1.41,wait))
    var tap:=sin(PI*smoothstep(-.86,-.62,time))
    var load:=smoothstep(-.47,-.06,time)
    var relax:=smoothstep(.52,.79,time)
    var wrap:=smoothstep(.85,1.11,time)
    return .52-.43*tap+.48*load-.85*relax+.37*wrap

func local_point(side:int,p:Vector3)->Vector2:
    var x:=p.x if side==0 else -p.x
    var y:=p.y if side==0 else -p.y
    return roots[side]+x_axis*(x+.09*p.z)+Vector2(-x_axis.y,x_axis.x)*(y+.08*p.z)

# Prebind the two gloves to shared vertices. The barrel, knob and cuff
# outside the patch are not weighted, so there is no seam when it turns.
func bind(id:int,texture:Texture2D,offset:Vector2):
    cache=id
    cloth=texture
    texture_size=texture.get_size()
    sheet_offset=offset
    var pair:Vector4=PAIRS[id]
    roots[0]=Vector2(pair.x,pair.y)
    roots[1]=Vector2(pair.z,pair.w)
    x_axis=(roots[1]-roots[0]).normalized()
    anchor=((roots[0]+roots[1])*.5).round()
    region=Rect2(anchor-Vector2(18,14),Vector2(36,28))
    if id==7:region=Rect2(101,110,35,26)
    if id==8:region=Rect2(99,105,39,28)
    pos.clear()
    uv.clear()
    tris.clear()
    color.clear()
    tones.clear()
    skin_points.clear()
    var stride:=int(region.size.x)+1
    for y in int(region.size.y)+1:
        for x in stride:
            var pt:=region.position+Vector2(x,y)
            var k:=pos.size()
            uv.append((offset+pt)/texture_size)
            pos.append(pt)
            color.append(Color.WHITE)
            var d0:=pt.distance_squared_to(roots[0])
            var d1:=pt.distance_squared_to(roots[1])
            var side:=0 if d0<d1 else 1
            var dir:=Vector2(-x_axis.y,x_axis.x)
            var v:Vector2=pt-roots[side]
            var along:=v.dot(x_axis)*(1 if side==0 else -1)
            var across:=v.dot(dir)*(1 if side==0 else -1)
            var digit:=clampi(roundi(along/2.38+1.5),0,3)
            if along>1.7 and across>1:digit=4
            var start:=side*19+digit*4
            var joint:=clampf((across+4.1)/3.2,0,3)
            if digit==4:joint=clampf((5-along)/3.5,0,2)
            var weight:=(1.0-smoothstep(3.9,7.6,v.length()))*smoothstep(0,3,minf(minf(x,y),minf(region.size.x-x,region.size.y-y)))
            weight*=smoothstep(0,2.5,absf(d0-d1)*.05)
            skin_points.append(Vector2(start+joint,weight))
            var seam:=absf(along-(digit-1.5)*2.38)
            tones.append(weight*(smoothstep(.6,1.2,seam) if digit<4 else .14))
            if x and y:tris.append_array(PackedInt32Array([k-stride-1,k-stride,k,k-stride-1,k,k-1]))

func update(ink:=Color.WHITE):
    for side in 2:curl(side,aim(side))
    var shifts:=PackedVector2Array()
    for k in 38:
        var side:=0 if k<19 else 1
        shifts.append(local_point(side,bones[k])-local_point(side,rest[k]))
    for k in pos.size():
        var data:=skin_points[k]
        var j:=int(data.x)
        var move:=shifts[j].lerp(shifts[mini(37,j+1)],data.x-j)
        var pt:=uv[k]*texture_size-sheet_offset
        pos[k]=pt+move.limit_length(3.6)*data.y*.63
        var light:=1.02-.22*tones[k]-.045*move.y*data.y
        if data.y==0:light=1
        color[k]=Color(light,light,light*ink.b,1)

    # The sewn panels distribute a finger's load to adjacent vertices.
    # Fixed perimeter vertices keep the cloth flush with the parent cel.
    var stride:=int(region.size.x)+1
    for axis in [1,stride,1,stride]:
        var src:=pos.duplicate()
        for k in range(stride+1,pos.size()-stride-1):
            if k%stride==0 or k%stride==stride-1:continue
            pos[k]=(src[k-axis]+src[k]*2+src[k+axis])*.25

func patch(c:Node2D):
    RenderingServer.canvas_item_add_triangle_array(c.get_canvas_item(),tris,pos,color,uv,
        PackedInt32Array(),PackedFloat32Array(),cloth.get_rid())

func draw(c:Node2D,tex:Texture2D,id:int,transform:Transform2D,area:Rect2,offset:=Vector2.ZERO):
    active=true
    if cache!=id or cloth!=tex or sheet_offset!=offset:bind(id,tex,offset)
    update(c.attack_ink)
    var r:=region
    c.draw_set_transform_matrix(transform)
    for strip in [Rect2(area.position,Vector2(area.size.x,r.position.y-area.position.y)),
        Rect2(area.position.x,r.end.y,area.size.x,area.end.y-r.end.y),
        Rect2(area.position.x,r.position.y,r.position.x-area.position.x,r.size.y),
        Rect2(r.end.x,r.position.y,area.end.x-r.end.x,r.size.y)]:
        if strip.has_area():c.draw_texture_rect_region(tex,strip,Rect2(strip.position+offset,strip.size),c.attack_ink)
    patch(c)
    c.draw_set_transform(Vector2.ZERO)

# Optional inspection view. Both panels consume the very same coordinates
# used for this frame. No animation runs on the HUD's own clock.
func inspect_pose(c:Node2D):
    var x:=1091
    c.draw_rect(Rect2(917,169,347,451),Color("091b2af4"))
    c.draw_rect(Rect2(917,169,347,4),Color("ffce55"))
    c.call("label",936,201,"BATTING GRIP",18,Color("ffce55"))
    c.call("label",1163,201,"3x",16,Color.WHITE)
    var zoom:=7.2
    c.draw_set_transform(Vector2(x,313)-anchor*zoom,0,Vector2.ONE*zoom)
    patch(c)
    c.draw_set_transform(Vector2.ZERO)
    c.draw_line(Vector2(936,426),Vector2(1243,426),Color("395466"),1)
    c.call("label",936,454,"FINGER JOINTS",17,Color.WHITE)
    for side in 2:
        var tint:=Color("66e5de") if side==0 else Color("ffc654")
        var origin:=Vector2(1001+side*169,535)
        for f in 5:
            var root:=side*19+4*f
            for j in (2 if f==4 else 3):
                var a:=bones[root+j]
                var b:=bones[root+j+1]
                var p:=origin+Vector2(a.x+.35*a.z,a.y+.18*a.z)*10
                var q:=origin+Vector2(b.x+.35*b.z,b.y+.18*b.z)*10
                c.draw_line(p,q,tint.darkened(.14*j),3.5,true)
                c.draw_circle(p,4.7,Color("102333"))
                c.draw_circle(p,3.1,tint)
        c.call("label",int(origin.x)-35,601,"TOP" if side==0 else "BOTTOM",15,tint)
