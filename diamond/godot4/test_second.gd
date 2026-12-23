extends SceneTree
const Game=preload("res://field_game.gd")
const Flight=preload("res://flight.gd")
var failures:=0

func replay(hz:int,speed:float,order:int,expected:String,defense:=1.0):
    var p=Game.new()
    var hit=Flight.new()
    hit.pos=Vector3(0,0,1)
    hit.velocity=Vector3(8,40,9)
    hit.top=173
    var runner:={"speed":speed}
    p.start(hit,[null,null,null],0,runner,{"field":defense},false)
    var ok:=true
    var caught:=-1.0
    var released:=-1.0
    var receiver:=-1.0
    var destination:=0
    for tick in range(25*hz):
        if tick*2==9*hz and order!=0:p.command_run(order>0)
        var before:float=p.race[0].progress
        var previous_owner:int=p.owner
        p.step(1.0/hz)
        var step:float=p.race[0].progress-before
        ok=ok and step>=0 and step<=p.race[0].pace/hz+.00001
        if p.owner>=0 and caught<0:caught=p.clock
        if p.thrown and released<0:
            released=p.clock
            destination=p.towards
        if p.owner>=0 and previous_owner>=0 and p.owner!=previous_owner:
            receiver=p.clock
            ok=ok and p.players[p.owner].distance_to(p.BAG[destination])<.05
        if p.done:break
    ok=ok and p.done and p.is_hit and p.result==expected and caught>0 and p.runs==0
    if expected=="SINGLE":
        ok=ok and p.bases==[runner,null,null] and p.outs==0 and released<0
    elif expected=="SINGLE + TAG OUT":
        ok=ok and p.bases.count(null)==3 and p.outs==1 and p.race[0].out
        ok=ok and destination==2 and caught<released and released<receiver and receiver<p.clock
        ok=ok and (2-p.race[0].progress)*27.432<.72
    else:
        var goal:=2 if expected=="DOUBLE" else 3
        ok=ok and p.bases[goal-1]==runner and p.outs==0 and destination==goal
        ok=ok and caught<released and released<receiver and p.race[0].arrived<=receiver
    print(hz,"Hz speed ",speed," order ",order," result ",p.result," catch ",caught," released ",released," received ",receiver," done ",p.clock," ok ",ok)
    if not ok:failures+=1

func _init():
    for hz in [30,120,240]:
        replay(hz,.8,0,"SINGLE")
        replay(hz,.8,1,"SINGLE + TAG OUT")
        replay(hz,.8,-1,"SINGLE")
        replay(hz,1.0,0,"DOUBLE")
        replay(hz,1.2,0,"TRIPLE")
        replay(hz,1.0,-1,"DOUBLE")
    quit(failures)
