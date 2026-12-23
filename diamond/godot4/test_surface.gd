extends SceneTree

const R = preload("res://receive.gd")
const S = preload("res://mitt_surface.gd")

func _init():
    var s := S.new(null)
    var faults := 0
    var area := INF
    var prev := PackedVector2Array()
    var peak := 0.0
    var seam := INF
    var gap := 0.0
    for n in range(-96,97):
        var age := n/240.0
        s.shape(R.fold(age,true),age,true)
        for i in range(0,s.indices.size(),3):
            var a := s.points[s.indices[i]]
            var b := s.points[s.indices[i+1]]
            var c := s.points[s.indices[i+2]]
            area=minf(area,(b-a).cross(c-a))
        if prev.size():
            for i in s.points.size():
                peak=maxf(peak,s.points[i].distance_to(prev[i]))
        prev=s.points.duplicate()
        var width := s.points[13*S.N+17].x-s.points[13*S.N+7].x
        if n==0 and not is_equal_approx(width,15.0):faults+=1
        if age>=.113:
            gap=maxf(gap,width)
            seam=minf(seam,width)
        for k in range(21*S.N,s.points.size()):
            if not s.points[k].is_equal_approx(s.uv[k]*256-Vector2(168,82)):
                faults+=1
    if area<=0 or peak>1.25 or gap>1.5 or seam<.2:faults+=1
    for n in range(97):
        var age := n/240.0
        s.shape(R.fold(age,false),age,false)
        for i in s.points.size():
            if s.front[i].a>0.0 or not s.points[i].is_equal_approx(s.uv[i]*256-Vector2(168,82)):
                faults+=1
    print("surface vertices=",s.points.size()," min cross=",area," max step=",peak," seam=",seam,"..",gap," failures=",faults)
    quit(1 if faults else 0)
