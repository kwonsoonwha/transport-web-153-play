extends RefCounted
# PixelLab catch #6. Opposing rolls share the same grid as the web and
# heel. Mesh coordinates are in local sprite pixels, origin at the pocket.
const N := 25
const HALF := 7.5
var points := PackedVector2Array()
var uv := PackedVector2Array()
var tint := PackedColorArray()
var front := PackedColorArray()
var indices := PackedInt32Array()
var source: Texture2D
var last := Vector4(INF,INF,INF,INF)

func _init(texture:Texture2D):
    source=texture
    for row in N:
        for col in N:
            var p := Vector2((col-12)*1.5,(row-13)*1.7)
            uv.append((p+Vector2(168,82))/256.0)
            if row==0 or col==0:continue
            var k := row*N+col
            indices.append_array(PackedInt32Array([k-N-1,k-N,k,k-N-1,k,k-1]))
    points.resize(N*N)
    tint.resize(N*N)
    front.resize(N*N)

func shape(fold:Vector2,age:float,secured:bool):
    var pressure := sin(PI*smoothstep(0,.104,age)) if secured else 0.0
    var burial := smoothstep(.009,.061,age) if secured else 0.0
    var state := Vector4(fold.x,fold.y,pressure,burial)
    if state==last:return
    last=state
    var fingers := fold.x/.36
    var thumb := -fold.y/.43
    # The little finger leads. The index side catches up near full grip.
    var lead := fingers*(1.0-fingers)
    var squeeze := (fingers+thumb)*.5
    for row in N:
        var y := (row-13)*1.7
        var heel := 1.0-smoothstep(3.0,11.9,y)
        var cup := 1.0-.16*smoothstep(4.0,15.0,-y)
        var curl := smoothstep(1.0,17.0,-y)
        for col in N:
            var k := row*N+col
            var x := (col-12)*1.5
            var w := absf(x)
            var force := thumb if x>0 else fingers+lead*lerpf(-.34,.31,smoothstep(3,15,w))
            var rim := minf(1,w/HALF)
            var pocket := 1.0-smoothstep(0,10,Vector2(x,y).length())
            var lip := 1.0-smoothstep(0,4,absf(w-HALF))
            # Inner edge travels farther than the thick outside padding.
            # The finger tips turn over the ball. The cuff stays planted.
            var reach := rim*(1.0-.38*smoothstep(HALF,17,w))*cup
            var dx := -signf(x)*7.18*reach*force
            var dy := curl*(3.1*squeeze+1.55*force)+pressure*(1.65*pocket-.76*rim)
            # The seam bows toward the thumb as the fingertips curl across
            # the upper half of the pocket. Keep both rims on the same curve.
            var v := y+heel*dy
            var bow := (1.7*cos(.22*(v+1.0))+.12*v)*squeeze*heel
            points[k]=Vector2(x+heel*dx+bow,v)
            var light := 1.0+lip*(.075+force*.14)-pocket*(.39+pressure*.23)-.14*curl*force
            tint[k]=Color(light,light,light,1)
            # Keep the ball in front until it has actually entered. Both
            # padded edges use the same vertices as the underlying leather.
            var depth := w+maxf(0,absf(y)-3.2)*.54
            var cover := smoothstep(6.0,7.5,depth-14.0*(1.0-burial)) if burial>0 else 0.0
            front[k]=Color(light,light,light,cover)

func layer(c:Node2D,top:bool):
    RenderingServer.canvas_item_add_triangle_array(c.get_canvas_item(),indices,
        points,front if top else tint,uv,PackedInt32Array(),PackedFloat32Array(),source.get_rid())

func render(c:Node2D,transform:Transform2D,fold:Vector2,age:float,secured:bool,ball:Vector2):
    shape(fold,age,secured)
    c.draw_set_transform_matrix(transform)
    layer(c,false)
    if secured:
        c.draw_set_transform(Vector2.ZERO)
        c.call("draw_ball",ball,13.0)
        # Both rolls shade the ball as it seats. Its centre and radius do
        # not change here, including catches near the edge of the pocket.
        var shadow := smoothstep(.022,.103,age)
        c.draw_circle(ball,13.0,Color(.18,.065,.033,.84*shadow))
        c.draw_set_transform_matrix(transform)
        layer(c,true)
    # Route laces along the deformed edges, including the thumb side.
    for side in [-1,1]:
        for row in range(7,14,2):
            var col:int = 12+side*(7 if row==7 else 8)
            var p := points[row*N+col]
            var q := points[(row+1)*N+col+side]
            c.draw_line(p,q,Color("50210e"),1.52)
            c.draw_line(p+Vector2(0,-.4),q+Vector2(0,-.4),Color("ffa74a"),.77)
        var edge := PackedVector2Array()
        for row in range(8,18):
            edge.append(points[row*N+12+5*side])
        c.draw_polyline(edge,Color(.23,.06,.015,.31+.61*last.w),1.0)
