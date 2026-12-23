extends SceneTree
const Play=preload("res://field_game.gd")
const Flight=preload("res://flight.gd")
func _init():
    var rng:=RandomNumberGenerator.new()
    rng.seed=8134
    var counts:={}
    var fails:=0
    var tag_tests:=0
    for j in range(925):
        var hit:=Flight.new()
        hit.pos=Vector3(0,0,1)
        var angle:=rng.randf_range(-1,1)
        var elev:=rng.randf_range(-.4,1.3)
        hit.velocity=Vector3(sin(angle)*cos(elev),cos(angle)*cos(elev),sin(elev))*rng.randf_range(4,55)
        hit.top=173
        var p:=Play.new()
        var who:={"speed":rng.randf_range(.8,1.2)}
        var initial:Array=[who if j&1 else null,who if j&2 else null,who if j&4 else null]
        if j>=900:
            initial=[null,null,who]
            hit.velocity=Vector3(0,14.0+(j-900)*.1,31.0)
        p.start(hit,initial,2 if j>=900 else j%3,who,{"field":rng.randf_range(.8,1.2)},true)
        if j%2:p.choose(1+j%4)
        for i in range(180):
            p.step(.2)
            if p.done:break
        if p.done and p.race[-1].out and p.race[-1].progress>=1 and not p.was_fly and not p.ground_out and p.outs==1:
            tag_tests+=1
            if not p.is_hit or not p.result.begins_with(["","SINGLE","DOUBLE","TRIPLE"][floori(p.race[-1].progress)]):fails+=1
        if not p.done or (j>=900 and (not p.was_fly or p.runs!=0 or p.outs!=1)) or (p.prior+p.outs<3 and not p.foul and 1+initial.count(who)!=p.bases.count(who)+p.outs+p.runs):
            fails+=1
            if fails<10:print("FAIL ",j," ",hit.velocity," pos:",p.pos," owner:",p.owner," towards:",p.towards," handler:",p.handler," result:",p.result," race:",p.race," recv:",p.receiving," players:",p.players)
        counts[p.result]=counts.get(p.result,0)+1
    # Safer automatic running may avoid every unforced tag in the random
    # sample. Also require a real tag on an explicitly requested stretch.
    var risky:=Play.new()
    var drive:=Flight.new()
    drive.pos=Vector3(0,0,1)
    drive.velocity=Vector3(8,40,9)
    drive.top=173
    risky.start(drive,[null,null,null],0,{"speed":.8},{"field":1.0},false)
    risky.step(4.5)
    risky.command_run(true)
    risky.step(15.0)
    if risky.done and risky.outs==1 and risky.race[-1].out and risky.race[-1].progress>=1 and risky.race[-1].progress<2 and not risky.was_fly and not risky.ground_out:
        tag_tests+=1
        if not risky.is_hit or risky.result!="SINGLE + TAG OUT":fails+=1
    else:
        fails+=1
    if tag_tests==0:fails+=1
    print(tag_tests," extra-base tags; ",counts," failures ",fails)
    quit(fails)

