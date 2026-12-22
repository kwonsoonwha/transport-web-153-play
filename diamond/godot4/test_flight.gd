extends SceneTree
func _init():
    var f = preload("res://flight.gd").new()
    var src = FileAccess.open(ProjectSettings.globalize_path("res://../../work/ballbuild/g4tools/trace.json"),FileAccess.READ)
    var refs = JSON.parse_string(src.get_as_text())
    var worst := 0.0
    var duration := 0.0
    var n := 0
    for row in refs:
        f.aim(int(row[0]),Vector2(row[1],row[2]),Vector3(-.37,16.78,1.88),row[3])
        duration=maxf(duration,absf(f.duration-row[4]))
        var k := 0
        for point in row[5]:
            worst=maxf(worst,f.path[k].distance_to(Vector3(point[0],point[1],point[2])))
            n+=1
            k+=1
    print("flights=",refs.size()," samples=",n," max metres=",worst," max seconds=",duration)
    if worst>.0001 or duration>.00001:
        quit(1)
        return
    call_deferred("drill")
func drill():
    var g = load("res://bullpen.tscn").instantiate()
    root.add_child(g)
    g.set_physics_process(false)
    var trials := 0
    var max_error := 0.0
    for kind in 10:
        for lead in [-1.0,.322,.24,.23,.18,.134,.096,.05,.035,.02]:
            g.prepare(kind)
            g.fire()
            while g.playing:
                if lead>=0 and g.time>=g.meeting-lead*.6 and g.swinging==INF:
                    g.fire()
                g.step(1.0/240)
            var should_hit = lead>=0 and absf((g.meeting-g.swinging)/.6-.134)<.092
            var outcome = "CONTACT" if should_hit else ("SWING & MISS" if lead>=0 else "CALLED STRIKE")
            if g.result!=outcome or g.contact!=should_hit or g.secured==should_hit:
                printerr("FAIL ",kind," ",lead," ",g.result)
                quit(1)
                return
            if not should_hit:
                max_error=maxf(max_error,g.ball_at(g.caught_at).distance_to(g.pocket()))
            trials+=1
    print("drills=",trials," max pocket error px=",max_error)
    for kind in 10:
        for delta in [-70.0,70.0]:
            g.prepare(kind)
            g.glove_target = delta
            g.fire()
            while g.playing:
                g.step(1.0/240)
            if g.secured or g.loose.pos.y > -5.0:
                printerr("spurious catch ",kind,delta)
                quit(1)
                return
    print("20/20 missed pockets, continued trajectory")
    quit(0 if max_error<28 else 1)
