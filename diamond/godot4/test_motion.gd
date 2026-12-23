extends SceneTree
const D = preload("res://delivery.gd")
var failures := 0

func check(ok:bool,msg:String):
    if not ok:
        failures+=1
        if failures<6: printerr(msg)

func _init():
    call_deferred("run")

func run():
    var g=load("res://bullpen.tscn").instantiate()
    root.add_child(g)
    g.set_physics_process(false)
    var peak := 0.0
    var old := D.wrist_path(0)
    for n in range(1,27):
        var t := minf(D.HANDOFF,n/240.0)
        var wrist := D.wrist_path(t)
        var elbow := D.elbow_path(t)
        var ds := wrist.distance_to(old)
        peak=maxf(peak,ds)
        check(wrist.y>=old.y and ds<11.0,"hand discontinuity")
        check(elbow.distance_to(wrist)>14 and elbow.distance_to(wrist)<30,"arm chain")
        old=wrist
    check(old.distance_to(Vector2(157,143))<.01,"finish")
    check(g.ball_at(0).distance_to(D.MOUND+(D.FIST-D.PIVOT)*D.SCALE)<13,"release")
    var checks := 0
    for kind in 10:
        for lead in [.001,.02,.041,.045,.072,.096,.134,.184,.225,.227,.25,.322,.5,.65]:
            g.prepare(kind)
            g.fire()
            var pressed := false
            var phases := []
            var across := 0
            var held := 0
            var plate:Dictionary
            while g.playing:
                if not pressed and g.time+1.0/240 >= g.meeting-lead*.6:
                    g.step(g.meeting-lead*.6-g.time)
                    g.fire()
                    pressed=true
                var before:float=g.time
                g.step(1.0/240)
                if not pressed:continue
                var pose:Dictionary=g.swing_pose(g.time)
                var state:String=pose.sheet+str(pose.get("frame",""))
                if phases.is_empty() or phases[-1]!=state:phases.append(state)
                if state=="contact7":across+=1
                if state=="follow":
                    held+=1
                    if pose.recovery>=0:check(g.time>=g.caught_at+.075,"early return")
                if before < g.meeting and g.time>=g.meeting:
                    plate=g.swing_pose(g.meeting)
            check(plate.get("frame",-1)==7 if g.contact else plate.get("frame",-1)!=7,"wrong pose at crossing")
            check(across>=4 and held>=10,"missing swing")
            var expected := ["contact4","contact5","contact6","contact7","follow","contact0"]
            check(phases==expected,"poses "+str(phases))
            checks+=1
    g.new_round(true)
    for i in 10:
        g.fire()
        check(g.kind==i and g.prompt()=="WAIT","wrong pitch or prompt")
        while g.time<g.meeting-.08:g.step(1.0/240)
        if i%2==0:g.fire()
        while g.playing:g.step(1.0/240)
        check(g.results.size()==i+1 and (g.results[i]>0)==(i%2==0),"wrong round result")
    check(g.prompt()=="RETRY","round end")
    g.fire()
    check(g.kind==0 and g.results.is_empty() and g.playing,"retry")
    print("swings=",checks," max wrist delta per tick=",peak," failures=",failures)
    quit(1 if failures else 0)
