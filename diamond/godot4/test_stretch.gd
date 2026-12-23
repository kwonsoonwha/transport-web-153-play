extends SceneTree
const Play=preload("res://field_game.gd")
const Flight=preload("res://flight.gd")
var failures:=0

func check_play(runner:float,defense:float,command:int,expected:String,hz:int):
    var hit=Flight.new()
    hit.pos=Vector3(0,0,1)
    hit.velocity=Vector3(8,40,9)
    hit.top=173
    var p=Play.new()
    p.start(hit,[null,null,null],0,{"speed":runner},{"field":defense},false)
    var clicked:=false
    var bag:=0
    var caught:=-1.0
    var released:=-1.0
    var peak:=0.0
    var ok:=true
    for i in 24*hz:
        if command!=0 and not clicked and p.clock>=5.75:
            p.command_run(command>0)
            clicked=true
        var before:float=p.race[0].progress
        p.step(1.0/hz)
        if p.owner>=0 and caught<0:caught=p.clock
        if p.thrown and released<0:
            released=p.clock
            bag=p.towards
        var move:float=p.race[0].progress-before
        peak=maxf(peak,move)
        ok=ok and move>=0 and move<=p.race[0].pace/hz+.00001
        if p.done:break
    ok=ok and p.done and p.result==expected and p.is_hit and caught>0 and (released>caught if command>=0 else released<0 and p.race[0].arrived>=0)
    if expected=="DOUBLE":
        ok=ok and p.bases[1]!=null and bag==(2 if command>=0 else 0) and p.outs==0
    elif expected=="TRIPLE":
        ok=ok and p.bases[2]!=null and bag==3 and p.outs==0
    else:
        ok=ok and bag==3 and p.outs==1 and p.owner==p.receiving[3] and p.race[0].progress<3
    print(hz," Hz runner ",runner," defense ",defense," input ",command," ",p.result," pickup ",caught," throw ",released," base ",bag," time ",p.clock," max step ",peak," ok ",ok)
    if not ok:failures+=1

func _init():
    for hz in [240,120,30]:
        check_play(1,1,0,"DOUBLE",hz)
        check_play(1.2,1,0,"TRIPLE",hz)
        check_play(1,.8,0,"TRIPLE",hz)
        check_play(1,1,1,"DOUBLE + TAG OUT",hz)
        check_play(1.2,1,-1,"DOUBLE",hz)
    quit(failures)
