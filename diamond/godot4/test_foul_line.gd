extends SceneTree
const Play=preload("res://field_game.gd")
const Flight=preload("res://flight.gd")
var failures:=0

func _init():
    run.call_deferred()

func check(ok:bool,reason:String):
    if not ok:
        failures+=1
        printerr("FAIL ",reason)

func key(c,code):
    var event:=InputEventKey.new()
    event.keycode=code
    event.pressed=true
    c.league.input(c,event,false)

# Two real first pitches. The ball lands outside and crosses back before
# anyone touches it. Moving the input 5 ms to either side is a control.
func play(c,right:bool,tick:int):
    var m=c.league
    m.begin(c)
    m.rng.seed=13474 if right else 3894
    key(c,KEY_RIGHT if right else KEY_LEFT)
    for i in 800:
        if m.phase=="pitch" and c.time>=(.374 if right else .299)+tick*.005:break
        m.advance(c,1./120.)
    key(c,KEY_SPACE)
    var outside:=false
    var crossed:=false
    var first:=-1
    var relay:=false
    for i in 2500:
        if m.phase=="result":break
        m.advance(c,1./120.)
        if m.field==null:continue
        var f=m.field
        if f.landed and f.owner<0:
            if absf(f.pos.x)>f.pos.y:outside=true
            elif outside:crossed=true
        if f.owner>=0 and first<0:first=f.owner
        if f.thrown:relay=true
    check(m.phase=="result" and m.field!=null,"missing result")
    if m.field==null:return
    var p=m.field
    print(m.rng.seed," tick ",tick," ",p.result," ",p.clock," first ",first," final ",p.owner)
    if tick==0:check(outside and crossed,"line never crossed before pickup")
    if (tick>0 if right else tick<0):
        check(p.foul and not relay and m.strikes==1 and m.outs==0 and m.lineup[0]==0,"foul changes lineup")
    else:
        check(not p.foul and p.result=="GROUND OUT" and m.outs==1 and m.strikes==0,"fair result")
        check(first==(1 if right else 3) and relay and p.owner==(0 if right else 1),"missing cover")
        check(p.players[p.owner].distance_to(Play.BAG[1])<.05 and p.race[-1].progress<1,"missing force")

func run():
    var c=load("res://bullpen.tscn").instantiate()
    root.add_child(c)
    c.set_physics_process(false)
    for right in [true,false]:
        for tick in range(-2,3):play(c,right,tick)
    for x in [14,16]:
        var h:=Flight.new()
        h.pos=Vector3(0,0,1)
        h.velocity=Vector3(x,10,9)
        h.top=173
        var p:=Play.new()
        p.start(h,[null,null,{"speed":1.0}],2,{"speed":1.0},{"field":1.01},true)
        p.step(3)
        if x==14:
            check(p.was_fly and p.outs==1 and p.owner==1 and not p.foul,"catchable foul fly")
            check(p.height<=2.12 and p.players[1].distance_to(p.pos)<=.75,"catch out of reach")
        else:
            check(p.foul and p.outs==0 and p.bases[2]!=null,"out of play")
        check(p.done and p.runs==0,"foul run")
    c.queue_free()
    await process_frame
    print("Foul line failures ",failures)
    quit(1 if failures else 0)
