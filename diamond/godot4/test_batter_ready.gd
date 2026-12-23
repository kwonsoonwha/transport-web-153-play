extends SceneTree

func _init():
    run.call_deferred()

func run():
    var c=load("res://bullpen.tscn").instantiate()
    root.add_child(c)
    c.set_physics_process(false)
    var m=c.league
    m.begin(c)
    var r=c.batter_ready
    var h=c.fingers
    h.bind(0,r.body,Vector2.ZERO)
    h.update(c.attack_ink)
    var ok:bool=h.pos.size()==r.palm_indices.size() and h.region==Rect2(r.PALMS)
    var distinct:={}
    var worst:=0.0
    var least:=INF
    var radius:float=r.TIP.distance_to(r.GRIP)
    var count:=0
    for team in m.book.teams:
        for player in team.roster:
            count+=1
            var prior:Vector2=r.TIP
            var trace:=[]
            for i in 151:
                var age:=i/60.0
                r.pose(player,age,-.86+maxf(age-2,0.0))
                var tip:Vector2=r.wrist*r.TIP
                worst=maxf(worst,tip.distance_to(prior))
                prior=tip
                if i%30==0:trace.append(roundi(tip.y*100))
                if i==0 or i>=144:ok=ok and tip.is_equal_approx(r.TIP)
                ok=ok and absf(tip.distance_to(r.wrist*r.GRIP)-radius)<.001
                for p in h.roots:ok=ok and r.joint(p).distance_to(r.wrist*p)<.001
                for p in [Vector2(110,196),Vector2(130,188)]:ok=ok and r.joint(p)==p
                if i in [18,59,86,132]:
                    r.deform(h)
                    for j in range(0,r.indices.size(),3):
                        var a:Vector2=r.pts[r.indices[j]]
                        var b:Vector2=r.pts[r.indices[j+1]]
                        var d:Vector2=r.pts[r.indices[j+2]]
                        least=minf(least,(b-a).cross(d-a))
            distinct[str(trace)]=true
    m.lane=1
    m.bat_x=34
    m.strikes=1
    m.ready_pitch(c)
    ok=ok and m.bat_x==34
    m.finish_batter()
    m.ready_pitch(c)
    ok=ok and m.bat_x==0 and m.lane==0
    print("batters ",count," traces ",distinct.size()," tip step ",worst," min triangle cross ",least," grip/feet/lane ",ok)
    quit(0 if ok and count==54 and distinct.size()==54 and worst<4 and least>0 else 1)
