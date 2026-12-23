extends SceneTree
const Sweep = preload("res://barrel.gd")
const Delivery = preload("res://delivery.gd")
var fails := 0
var columns: Array[Vector2] = []

func _init():
    call_deferred("run")

func check(ok:bool, detail:String):
    if not ok:
        if fails<6: printerr(detail)
        fails+=1

# Measure against the actual visible barrel silhouette, including its rim.
# A one-pixel column is represented by its upper and lower opaque centres.
func gap(g, t:float, phase:float) -> float:
    var m := Sweep.projection(phase)
    var center:Vector2 = (g.ball_at(t)-g.BAT)/2.4+Delivery.PLANT
    var nearest := INF
    for i in columns.size():
        var y := columns[i]
        var v := Vector2(Sweep.CUT+i+.5,0)-Sweep.AXIS
        var a := m*(v+Vector2(0,y.x))
        var b := m*(v+Vector2(0,y.y))
        nearest = minf(nearest,center.distance_squared_to(Geometry2D.get_closest_point_to_segment(center,a,b)))
    return sqrt(nearest)*2.4-(6.2+8.3*clampf(t/g.meeting,0,1))

func run():
    var g = load("res://bullpen.tscn").instantiate()
    root.add_child(g)
    g.set_physics_process(false)
    var wood:Image=g.sweep.wood.get_image()
    var body:Image=g.sweep.jersey.get_image()
    var atlas:Image=g.strips["contact"].get_image()
    for x in range(Sweep.CUT,204):
        for y in range(80,108):
            check(body.get_pixel(x,y).a==0,"Stationary barrel fragment")
            var original := atlas.get_pixel(7*256+x,y)
            var moved := wood.get_pixel(x,y)
            check(moved.a==original.a and (original.a==0 or moved==original),"Incomplete moving barrel")
        var edges := Vector2(INF,-INF)
        for y in range(88,102):
            if wood.get_pixel(x,y).a>.5:
                edges.x=minf(edges.x,y+.5)
                edges.y=maxf(edges.y,y+.5)
        check(edges.x<=edges.y,"Missing barrel column")
        columns.append(edges)
    var worst := INF
    var trials := 0
    for k in 10:
        for lead in [.04199,.0421,.072,.134,.2259,.22601,.227836,.25,.322]:
            g.prepare(k)
            g.fire()
            g.step(g.meeting-lead*.6-g.time)
            g.fire()
            var should_hit:bool = lead>.042 and lead<.226
            var at_plate:Dictionary = g.swing_pose(g.meeting)
            if should_hit:
                check(at_plate.get("frame")==7 and gap(g,g.meeting,at_plate.phase)<-10,"Contact lacks visible overlap")
            else:
                var clear := INF
                for n in range(-400,51):
                    var t:float = g.meeting+n*.0005
                    if t<g.swinging or t>g.caught_at: continue
                    var pose:Dictionary = g.swing_pose(t)
                    if pose.get("frame")==7:
                        clear=minf(clear,gap(g,t,pose.phase))
                if lead>.226:
                    check(is_finite(clear),"Missing early swing")
                check(clear>2,"Visual overlap %s, %s, gap %s" % [k,lead,clear])
                worst=minf(worst,clear)
            while g.time<=g.caught_at:
                g.step(1.0/240)
            check(g.contact==should_hit and g.secured!=should_hit,"Wrong result")
            trials+=1
    print("barrel checks=",trials," min early miss clearance=",worst," failures=",fails)
    quit(1 if fails else 0)
