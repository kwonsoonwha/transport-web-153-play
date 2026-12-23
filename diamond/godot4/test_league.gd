extends SceneTree

var errors:=0
func check(ok:bool,msg:String):
    if not ok:
        errors+=1
        printerr("FAILED ",msg)

func _init():
    run.call_deferred()

func run():
    var c=load("res://bullpen.tscn").instantiate()
    root.add_child(c)
    c.set_physics_process(false)
    var m=c.league
    m.rng.seed=298
    m.length=1
    m.begin(c)
    m.bases=m.book.teams[0].roster.slice(1,4)
    var who=m.batter
    m.walk()
    check(m.bases[0]==who and m.scores==[1,0] and m.lineup[0]==1,"loaded walk")
    m.side=1
    m.scores=[2,3]
    m.after_result(c)
    check(m.phase=="over","walkoff")
    m.side=0
    m.outs=3
    m.after_result(c)
    check(m.phase=="over","home leading")
    m.side=1
    m.scores=[2,2]
    m.after_result(c)
    check(m.phase=="change" and m.inning==2 and m.side==0,"extras")
    var stats={}
    for n in 5:
        m.length=[1,1,1,3,9][n]
        m.begin(c)
        var count:=0
        while m.phase!="over" and count<700:
            if m.phase=="ready":
                count+=1
                m.pitch_id=count%10
                m.deliver(c)
                var lead:float=m.rng.randf_range(.04,.22) if n>0 else .134
                while m.phase=="pitch":
                    if m.side==0 and c.time>=c.meeting-.60*lead and c.swinging==INF:c.fire()
                    m.advance(c,1.0/120)
                if not c.contact: check(c.secured,"dropped pitch")
            if m.phase=="field":
                while m.phase=="field" and m.clock<35:m.advance(c,.025)
                if m.phase=="field":
                    printerr(m.field.race,m.field.pos,m.field.owner)
                    check(false,"field timeout")
                    break
            if m.phase=="result":
                stats[m.message]=stats.get(m.message,0)+1
                check(m.outs<=3 and m.strikes<3 and m.balls<4,"count")
                m.after_result(c)
            if m.phase=="change":m.ready_pitch(c)
        check(m.phase=="over" and m.inning>=m.length and m.scores[0]!=m.scores[1],"game result")
        print("FINAL ",m.length," innings, ",count," pitches, ",m.scores)
    print("League: ",stats," errors: ",errors)
    quit(1 if errors else 0)
