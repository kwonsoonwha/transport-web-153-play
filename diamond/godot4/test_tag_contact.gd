extends SceneTree
const Game=preload("res://field_game.gd")
const Flight=preload("res://flight.gd")
var failures:=0

func replay(hz:int,pace:float,out:bool):
    var p=Game.new()
    var hit=Flight.new()
    hit.pos=Vector3(0,0,1)
    hit.velocity=Vector3(8,40,9)
    hit.top=173
    var runner:={"speed":pace}
    p.start(hit,[null,null,null],0,runner,{"field":1.0},false)
    var ok:=true
    var caught:=-1.0
    var last:=0.0
    var drop:=0.0
    for tick in range(15*hz):
        if tick*2==9*hz:p.command_run(true)
        p.step(1.0/hz)
        if p.tag_bag==2:
            if caught<0:
                caught=p.secure_time
                ok=ok and p.outs==0 and not p.tag_contact
                ok=ok and p._pocket_at(2,caught).distance_to(p._catch_point(2))<.01
            var u:float=p.tag_fraction(p.clock)
            ok=ok and u>=last and p.owner==p.receiving[2] and not p.thrown
            last=u
            var gap:float=(2-p.race[0].progress)*27.432
            var pocket:Vector2=p.glove_local(p.clock)
            var separation:=pocket.distance_to(Vector2(clampf(pocket.x,gap,gap+.60),.14))
            drop=1.38-pocket.y
            if p.tag_contact:
                ok=ok and separation<=p.CONTACT_RADIUS and gap>0 and p.race[0].arrived<0
            elif gap>0:
                ok=ok and separation>p.CONTACT_RADIUS
        if p.done:break
    ok=ok and p.done and p.is_hit and caught>0 and p.clock>caught and p.tag_contact==out
    if out:
        ok=ok and p.outs==1 and p.result=="SINGLE + TAG OUT" and drop>1.0
    else:
        ok=ok and p.outs==0 and p.bases[1]==runner and p.result=="DOUBLE" and p.race[0].arrived>caught
    print("hz ",hz," pace ",pace," receive ",caught," decision ",p.clock," drop ",drop," result ",p.result," ok ",ok)
    if not ok:failures+=1

func _init():
    for hz in [30,120,240]:
        replay(hz,.8,true)
        replay(hz,.820,true)
        replay(hz,.836,false)
        replay(hz,.830,false)
    quit(failures)
