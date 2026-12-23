extends SceneTree

const W = preload("res://wind_glove.gd")
const P = preload("res://pitch_glove.gd")

func _init():
    var sheet := load("res://art/pitch.png").get_image() as Image
    var wind := W.new(sheet)
    var boundary := [-.69,-.59,-.49,-.39,-.29,-.21,-.117,-.033,0.0]
    var errors := 0
    var min_area := INF
    var max_step := 0.0
    var motion := []
    var hinges := {}
    for k in 8:
        var m := wind.gloves[k]
        m.pose(W.phase(boundary[k]))
        var start := m.points.duplicate()
        var shift := 0.0
        var before := start
        for step in range(1,25):
            var t := lerpf(boundary[k],boundary[k+1],step/24.0)
            m.pose(W.phase(t))
            for d in 14:
                if m.hand.bends[d]>.24:hinges[d]=true
            for j in m.points.size():
                if j<6*P.N and m.points[j].distance_to(m.base[j])>.001:errors+=1
                max_step=maxf(max_step,m.points[j].distance_to(before[j]))
                shift=maxf(shift,m.points[j].distance_to(start[j]))
            for j in range(0,m.tri.size(),3):
                var a := m.points[m.tri[j]]
                var b := m.points[m.tri[j+1]]
                var c := m.points[m.tri[j+2]]
                min_area=minf(min_area,(b-a).cross(c-a)*signf(m.across.cross(m.along)))
            before=m.points.duplicate()
        motion.append(snappedf(shift,.001))
    for at in [-.69,0.0]:
        if not P.flex(W.phase(at)).is_equal_approx(Vector2(.82,.82)):errors+=1
    if hinges.size()!=14 or min_area<.5 or max_step>.85:errors+=1
    print("wind glove travel=",motion," hinges=",hinges.size()," min cross=",min_area," max step=",max_step," errors=",errors)
    quit(1 if errors else 0)
