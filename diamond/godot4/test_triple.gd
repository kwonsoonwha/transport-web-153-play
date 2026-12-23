extends SceneTree

const Play=preload("res://field_game.gd")
const Flight=preload("res://flight.gd")

func _init():
    var failures:=0
    for prior in [0,1,2]:
        for dt in [1.0/240,1.0/120,1.0/30]:
            var f:=Flight.new()
            f.pos=Vector3(0,0,1)
            f.velocity=Vector3(-4,19,-2)
            f.top=173
            var p:=Play.new()
            var runner:={"speed":.9}
            p.start(f,[runner,runner,runner],prior,runner,{"field":1.03},false)
            var sequence:=[]
            while not p.done and p.clock<15:
                var before:=p.outs
                p.step(dt)
                if before<p.outs:sequence.append(p.owner)
            print("prior ",prior," dt ",dt," catch sequence ",sequence," outs ",p.outs," runs ",p.runs," result ",p.result)
            if sequence!=[[8,3,2],[8,3],[8]][prior] or not p.done or p.outs!=3-prior or p.runs!=0 or p.result!=["TRIPLE PLAY","DOUBLE PLAY","FIELDER'S CHOICE"][prior]:
                failures+=1
    quit(failures)
