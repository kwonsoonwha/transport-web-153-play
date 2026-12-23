extends RefCounted
# Original defense.webp leather, in a wrist-aligned local coordinate frame.
const Rig = preload("res://hand_rig.gd")
const N := 25
var rig := Rig.new()
var skin:Texture2D
var uv := PackedVector2Array()
var vertices := PackedVector2Array()
var shade := PackedColorArray()
var rim := PackedColorArray()
var tris := PackedInt32Array()
var width:float
var depth:float

func _init(texture:Texture2D,center:Vector2,angle:float,span:float,cup:float):
    skin=texture
    width=span
    depth=cup
    for y in N:
        for x in N:
            var rest := Vector2(x-12,y-12)*1.4
            uv.append((center+rest.rotated(angle))/256.0)
            if x and y:
                var k := y*N+x
                tris.append_array(PackedInt32Array([k-N-1,k-N,k,k-N-1,k,k-1]))
    vertices.resize(N*N)
    shade.resize(N*N)
    rim.resize(N*N)

func shape(fingers:float,thumb:float,cover:float):
    rig.pose(fingers,thumb)
    var delta:=PackedVector3Array()
    delta.resize(5)
    for row in N:
        var y := (row-12)*1.4
        for f in 5: delta[f]=rig.offset(f,y)
        var cuff := 1.0-smoothstep(3.0,9.8,y)
        for col in N:
            var k := row*N+col
            var x := (col-12)*1.4
            var lane := clampf((x+12)/3.5,0,3)
            var lo := mini(int(lane),2)
            var w := smoothstep(-2,4,x)
            var change := delta[lo].lerp(delta[lo+1],lane-lo).lerp(delta[4],w)
            var grip := lerpf(lerpf(rig.grip[lo],rig.grip[lo+1],lane-lo),rig.grip[4],w)
            var side := absf(x)
            var outer := smoothstep(5.6,13,side)
            var close := -signf(x)*minf(side,5.6)*.91*grip
            var dx := lerpf(close,.33*close+.18*change.x,outer)*(1.0-.34*smoothstep(3,12,-y))
            var dy := change.y*.58+smoothstep(1,14,-y)*1.2*grip
            var spread := 1+(width-1)*cuff
            vertices[k]=Vector2((x+cuff*dx)*spread,y+cuff*dy+smoothstep(0,11,-y)*outer*grip*1.5)
            var pocket := 1.0-smoothstep(0,7,Vector2(x,y).length())
            var light := 1.09-.021*change.z-.36*pocket*depth+.12*outer
            shade[k]=Color(light,light,light)
            var edge := side+maxf(0,absf(y)-3)*.44
            rim[k]=Color(light,light,light,cover*lerpf(smoothstep(4.15,5.6,edge),1.0,smoothstep(.78,1.0,minf(fingers,thumb))))

func layer(c:Node2D,t:Transform2D,front:bool):
    c.draw_set_transform_matrix(t)
    RenderingServer.canvas_item_add_triangle_array(c.get_canvas_item(),tris,vertices,
        rim if front else shade,uv,PackedInt32Array(),PackedFloat32Array(),skin.get_rid())
    c.draw_set_transform(Vector2.ZERO)
