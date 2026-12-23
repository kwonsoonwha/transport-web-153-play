extends SceneTree

func _init():
    call_deferred("run")

func run():
    var g = load("res://bullpen.tscn").instantiate()
    root.add_child(g)
    g.league.phase="training"
    g.set_physics_process(false)
    var s = g.stands
    var ok := true
    for mode in ["hit","whiff","take","loose"]:
        g.glove_target = 70.0 if mode=="loose" else 0.0
        g.fire()
        ok = ok and s.exit_speed==0 and s.reaction_time<0 and s.right>s.left
        g.inspect_frame(g.meeting-.08-g.time if mode=="hit" else .92)
        if mode in ["hit","whiff"]: g.fire()
        g.inspect_frame(g.meeting-.001-g.time)
        ok = ok and s.reaction_time<0 and s.exit_speed==0 and s.pitch_speed==151
        g.inspect_frame(.51)
        print("stadium ",mode," contact=",g.contact," secured=",g.secured," speed=",s.exit_speed," red=",s.left," blue=",s.right)
        if mode=="hit":
            ok = ok and g.contact and not g.secured and s.exit_speed>150 and s.right>.8 and s.left<.1
        elif mode=="loose":
            ok = ok and not g.secured and not g.contact and s.reaction_time<0 and s.exit_speed==0
        else:
            ok = ok and g.secured and not g.contact and s.exit_speed==0 and s.left>s.right
        var frozen = s.clock
        g._physics_process(.1)
        ok = ok and is_equal_approx(frozen,s.clock)
        g.prepare(0)
    g.ambience.unlock()
    g.volume(0)
    ok = ok and not g.ambience.is_processing()
    g.ambience.pause_audio(true)
    g.volume(.72)
    ok = ok and not g.ambience.is_processing()
    g.ambience.pause_audio(false)
    ok = ok and g.ambience.is_processing()
    print("stadium PASS" if ok else "stadium FAIL")
    for player in g.ambience.get_children(): player.stop()
    await create_timer(.20).timeout
    g.queue_free()
    await create_timer(.15).timeout
    quit(0 if ok else 1)
