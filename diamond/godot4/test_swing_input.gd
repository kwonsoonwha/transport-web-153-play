extends SceneTree
var errors:=0
var c
var m
var dt:=1.0/120.0
func _init():
    run.call_deferred()

func check(ok:bool,why:String):
    if not ok:
        errors+=1
        if errors<8:printerr("FAIL ",why)

func start():
    m.rng.seed=2
    m.begin(c)
    m.deliver(c)

func until(t:float):
    while m.phase=="pitch" and c.time<t:m.advance(c,dt)

func press(tap:bool):
    if tap:
        var e:=InputEventScreenTouch.new()
        e.index=1
        e.position=Vector2(540,370)
        e.pressed=true
        c._input(e)
    else:
        var e:=InputEventKey.new()
        e.keycode=KEY_SPACE
        e.pressed=true
        c._input(e)

func trial(tap:bool):
    start()
    until(-.23)
    press(tap)
    check(not m.pending_swing and c.swinging==INF,"before commitment")
    until(-.08)
    press(tap)
    press(tap)
    check(m.pending_swing and c.swinging==INF,"once before release")
    c.toggle_pause()
    var stamp:float=c.time
    m.advance(c,dt)
    check(m.pending_swing and c.time==stamp,"pause preserves single request")
    c.toggle_pause()
    until(0)
    var swing:float=c.swinging
    check(not m.pending_swing and swing>=0 and swing<dt,"start at release")
    until(c.meeting-.08)
    press(tap)
    check(c.swinging==swing,"no second swing")
    until(3)
    check(m.phase=="result" and m.strikes==1 and m.message=="SWING AND MISS" and not c.contact,"real early miss")
    start()
    until(-.08)
    press(tap)
    m.open_menu(c)
    start()
    until(.03)
    check(not m.pending_swing and c.swinging==INF,"no stale request")
    until(c.meeting-.08)
    press(tap)
    until(c.meeting+.01)
    check(c.contact and m.field!=null,"timed hit")
    start()
    until(c.meeting+.001)
    press(tap)
    check(c.swinging==INF and not c.contact and m.late_press,"no post-plate hit")
    until(3)
    check(m.message=="CALLED STRIKE" and m.strikes==1,"late cannot change result")

func run():
    c=load("res://bullpen.tscn").instantiate()
    root.add_child(c)
    c.set_physics_process(false)
    c.volume(0) # Input tests step many pitches in one frame without an audio clock.
    m=c.league
    for hz in [30,120,240]:
        dt=1.0/hz
        for tap in [true,false]:trial(tap)
    var count:=0
    var unreachable:=0
    m.side=0
    for team in m.book.teams:
        for player in team.roster:
            m.batter=player
            for big in [false,true]:
                m.power=big
                for lane in [-34,0,34]:
                    m.bat_x=lane
                    for x in [-.32,-.16,0,.16,.32]:
                        for z in [.8,.94,1.0,1.12]:
                            var ball:=Vector3(x,0,z)
                            var width:float=m.guide_window(ball)
                            if width==0:unreachable+=1
                            for offset in [-.1,-.08,-.04,0,.04,.08,.1]:
                                # Independent evaluation of the existing ellipse.
                                var err:=Vector3((x-lane/280.0)/(.218*player.contact*(.82 if big else 1.0)),(z-1)/.18,offset/(.092*(.79 if big else 1.0)))
                                check((absf(offset)<width)==(err.length()<1),"guide mismatch")
                                count+=1
    print("inputs 6 sets, guide samples ",count," out of range ",unreachable," errors ",errors)
    c.queue_free()
    await process_frame
    await create_timer(.25).timeout
    quit(1 if errors else 0)
