extends SceneTree
const Play=preload("res://field_game.gd")
const Flight=preload("res://flight.gd")
var failures:=0
const FAST={"name":"A","speed":1.19}
const MID={"name":"B","speed":1.0}
const SLOW={"name":"C","speed":.88}
const BAT={"name":"D","speed":1.14}

func check(ok:bool,why:String):
    if not ok:
        failures+=1
        if failures<=10:printerr("FAIL ",why)

func play(v:Vector3,manual:bool,bases:Array=[null,null,null],prior:=0):
    var f:=Flight.new()
    f.pos=Vector3(0,0,1)
    f.velocity=v
    f.top=173
    var p:=Play.new()
    p.start(f,bases,prior,BAT,{"field":1.01},manual)
    return p

func complete(p):
    while not p.done and p.clock<45:p.step(.05)
    check(p.done,"live ball timeout: %s, owner=%s, handler=%s, towards=%s"%[p.pos,p.owner,p.handler,p.towards])
    if not p.foul and p.prior+p.outs<3:
        check(p.bases.count(null)+p.race.size()==3+p.outs+p.runs,"lost a runner")

func _init():
    var deep:=Vector3(0,29,26)
    var carry:=Vector3(7,26,12)
    var short:=Vector3(11,26,0)
    var p=play(deep,false,[null,null,FAST])
    p.command_run(false)
    complete(p)
    check(p.was_fly and p.runs==0 and p.bases[2]==FAST,"hold at third")
    p=play(deep,false,[null,null,FAST])
    p.command_run(true)
    p.step(4.0)
    check(p.race[0].progress==3.0,"cannot leave before catch")
    complete(p)
    check(p.was_fly and p.runs==1 and p.outs==1,"send on tag up")
    p=play(deep,false,[null,null,FAST],2)
    p.command_run(true)
    complete(p)
    check(p.outs==1 and p.runs==0,"no tag-up on third out")
    p=play(carry,false)
    complete(p)
    check(p.result=="DOUBLE","unassisted double")
    p=play(carry,false)
    p.command_run(false)
    complete(p)
    check(p.bases[0]==BAT and p.result=="SINGLE","stop on first")
    p=play(short,false)
    p.command_run(true)
    complete(p)
    check(p.is_hit and p.outs==1 and p.result=="SINGLE + TAG OUT","extra-base throw")
    p=play(short,false)
    p.command_run(true)
    p.step(1.3)
    var progress:float=p.race[0].progress
    p.command_run(false)
    check(p.race[0].progress==progress and p.race[0].goal==1,"braking cannot warp")
    complete(p)
    check(p.result=="SINGLE" and p.outs==0,"hold cancels advance")
    p=play(carry,false,[FAST,MID,SLOW])
    p.command_run(false)
    complete(p)
    check(p.runs==1 and p.bases==[BAT,FAST,MID],"hold respects force chain")
    p=play(deep,true)
    p.command_run(true)
    check(p.run_order==0,"no control over opponent")
    var f:int=p.handler
    var from:Vector2=p.players[f]
    p.steer=Vector2(10.0,0)
    p.step(1.0)
    var dist:float=p.players[f].distance_to(from)
    check(dist>3.0 and dist<=p.speed(f)*.76 and p.players[f].x>from.x,"speed-limited steering")
    p.steer=Vector2.ZERO
    p.step(.3)
    check(p.players[f].x<from.x+dist,"release control")
    complete(p)
    check(p.was_fly and p.outs==1,"returned to fly")
    p=play(deep,true)
    p.steer=Vector2.RIGHT
    complete(p)
    check(not p.was_fly and p.backup>=0 and p.backup!=p.handler,"misplayed fly with backup")
    for target in [0,1]:
        p=play(Vector3(-26,28,1),true,[MID,null,FAST],1)
        p.winning_run=target
        p.steer=Vector2.RIGHT
        p.step(1.3)
        p.steer=Vector2.ZERO
        p.choose(1)
        while not p.done and p.clock<30:p.step(.025)
        print("LF grounder ",p.depth," ",p.result," runs ",p.runs," elapsed ",p.clock)
        check(p.done and p.runs==1 and p.race[0].progress==4.0 and p.walkoff==(target==1),"break from third after grounder reaches outfield")
    p=play(Vector3(7,26,12),true,[MID,MID,FAST],2)
    p.winning_run=1
    while not p.done and p.clock<30:p.step(.025)
    check(p.walkoff and p.runs==1 and p.outs==0 and p.race[-1].progress>=1,"winning run after forces clear")
    p=play(Vector3(2,45,25),true,[MID,MID,FAST],2)
    p.winning_run=1
    p.choose(1)
    check(p.selected==1,"accept a live target")
    while not p.homer and not p.done and p.clock<10:p.step(.025)
    check(p.homer and p.selected==0,"clear target when ball leaves park")
    p.choose(2)
    check(p.selected==0,"no dead-ball throw")
    complete(p)
    check(p.homer and p.runs==4,"walk-off slam counts all")
    for pace in [.239,.305]:
        p=play(Vector3(22,24,0),false,[null,null,MID],2)
        p.race[-1].pace=pace
        p.command_run(true)
        complete(p)
        print("third out at home ",p.result," ",p.race[-1].progress)
        check(p.outs==1 and p.runs==0 and p.race[0].out,"tag at home ends inning")
        check(p.result==("FIELDER'S CHOICE" if pace<.25 else "SINGLE + TAG OUT") and p.is_hit==(pace>.25),"credit reached base only")
    var rng:=RandomNumberGenerator.new()
    rng.seed=300
    for i in 300:
        var v:=Vector3(rng.randf_range(-22,22),rng.randf_range(8,46),rng.randf_range(-3,30))
        p=play(v,i%3==0,[FAST if i&1 else null,MID if i&2 else null,SLOW if i&4 else null],i/3%3)
        var changed:=false
        while not p.done and p.clock<45:
            if p.manual:
                if not changed or p.clock<4:p.steer=Vector2.from_angle(rng.randf_range(-PI,PI))
                elif i%2==0:p.steer=Vector2.ZERO
                if not changed:p.choose(i%4+1)
            elif p.clock<6:p.command_run(rng.randf()>.5)
            changed=true
            for r in p.race:
                if not r.out and not r.scored:check(r.progress<=r.goal,"no retreat past last bag")
            p.step(.25)
        complete(p)
    print("manual controls + 300 mixed plays, failures=",failures)
    quit(1 if failures else 0)
