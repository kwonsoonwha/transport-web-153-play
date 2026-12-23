extends SceneTree
const P = preload("res://pitch_glove.gd")

func _init():
    var errors := 0
    var min_area := INF
    var step := 0.0
    var travel := 0.0
    for m in [P.new(null,Vector2(135,95),Vector2(112,81),-1.0),P.new(null,Vector2(150,107),Vector2(146,128),1.0)]:
        var prev := PackedVector2Array()
        var activated := {}
        for tick in range(-207,324):
            m.pose(tick/240.0)
            for j in 14:
                if m.hand.bends[j]>.12:activated[j]=true
            for k in m.points.size():
                var distance:float=m.points[k].distance_to(m.base[k])
                if k<6*P.N and distance>.0001:errors+=1
                if tick==0 and distance>.0001:errors+=1
                travel=maxf(travel,distance)
                if prev.size():step=maxf(step,m.points[k].distance_to(prev[k]))
            prev=m.points.duplicate()
            for j in range(0,m.tri.size(),3):
                var a:Vector2=m.points[m.tri[j]]
                var b:Vector2=m.points[m.tri[j+1]]
                var c:Vector2=m.points[m.tri[j+2]]
                min_area=minf(min_area,(b-a).cross(c-a)*signf(m.across.cross(m.along)))
        if activated.size()!=14:errors+=1
    if min_area<.5 or travel<4 or step>.75:errors+=1
    print("pitch glove, min cross=",min_area," max travel=",travel," step=",step," errors=",errors)
    quit(1 if errors else 0)
