extends SceneTree
const Play=preload("res://field_game.gd")
const Flight=preload("res://flight.gd")
var failures:=0

func check(ok:bool,condition:String):
    if not ok:
        printerr("FAIL ",condition)
        failures+=1

func replay(v:Vector3,initial:Array,prior:int,target:int,step:float):
    var p:=Play.new()
    var f:=Flight.new()
    f.pos=Vector3(0,0,1)
    f.velocity=v
    f.top=173
    p.start(f,initial,prior,{"speed":1.0},{"field":1.01},true)
    if target:p.choose(target)
    var flight_seen:=false
    while not p.done and p.clock<22:
        p.step(step)
        flight_seen=flight_seen or p.thrown
        if prior<2 and p.owner<0 and not p.landed:
            for r in p.race:
                if r.origin>0 and r.progress!=r.origin:
                    check(false,"left early")
                    return p
        if p.tag_started>=0 and not p.done:
            check(p.was_fly and p.owner>=0 and p.outs>=1,"tag without catch")
    check(p.done and not p.is_hit and p.was_fly,"expected completed fly")
    if p.tag_started>=0:check(flight_seen,"missing throw")
    print(v," ",p.result," R=",p.runs," O=",p.outs," depth=",p.depth)
    return p

func _init():
    var fast={"speed":1.193333,"name":"Han"}
    var slow={"speed":.84,"name":"Kang"}
    var deep:=Vector3(0,29,26)
    for dt in [1.0/240,1.0/120,1.0/30]:
        var p=replay(deep,[null,null,fast],1,0,dt)
        check(p.runs==1 and p.outs==1 and p.result=="SAC FLY" and p.bases.count(null)==3,"safe at home")
        p=replay(deep,[null,null,slow],0,0,dt)
        check(p.runs==0 and p.bases[2]==slow and p.tag_started<0,"slow runner holds")
        p=replay(Vector3(0,22,26),[fast,null,fast],0,0,dt)
        check(p.runs==0 and p.tag_started<0 and p.bases[0]==fast and p.bases[2]==fast,"shallow hold")
        p=replay(deep,[null,null,fast],2,0,dt)
        check(p.runs==0 and p.outs==1 and p.tag_started<0,"third out")
        p=replay(Vector3(0,25,26),[null,null,fast],1,4,dt)
        check(p.runs==0 and p.outs==2 and p.result=="DOUBLE PLAY","tag at home")
        p=replay(Vector3(0,25,26),[null,null,fast],1,1,dt)
        check(p.runs==1 and p.outs==1,"throw to wrong base")
        p=replay(Vector3(15.95,24.215,26),[null,fast,null],0,3,dt)
        check(p.bases[2]==fast and p.bases[1]==null and p.runs==0 and p.outs==1,"advance to third")
        p=replay(Vector3(15.95,24.215,26),[null,fast,slow],0,3,dt)
        check(p.bases[1]==fast and p.bases[2]==slow,"occupied third")
    print("tag-up failures=",failures)
    quit(1 if failures else 0)
