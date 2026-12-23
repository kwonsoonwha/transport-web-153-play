extends SceneTree
const U = preload("res://unwind.gd")
const D = preload("res://delivery.gd")

func _init():
    var ok := true
    var peak := 0.0
    var foot_peak := 0.0
    var shaft := Vector2(-67,-15)
    var seam := Vector2(0,8)
    var last := U.support(0,156)
    var ticks := ceili(.278*240)
    for i in range(ticks+1):
        var t := minf(i/(.278*240),1.0)
        var shift := U.support(t,156)
        peak=maxf(peak,last.distance_to(shift))
        last=shift
        for near_side in [true,false]:
            for foot in [Vector2(95,185),Vector2(118,196),Vector2(137,188)]:
                var cleat := U.leg_point(t,foot,near_side)
                if near_side and t>=.32 or not near_side and t<=.32:
                    var planted:Vector2 = foot if near_side else foot+Vector2(-8,7)
                    ok = ok and cleat.is_equal_approx(planted)
                var preceding := U.leg_point(maxf(0,t-1.0/(.278*240)),foot,near_side)
                foot_peak=maxf(foot_peak,cleat.distance_to(preceding))
                if t==1:ok=ok and cleat.is_equal_approx(foot)
        var y_prev := -INF
        for y in [65,94,127,156,179,202]:
            var pt := U.support(t,y)
            ok = ok and y+pt.y>y_prev and (t<1 or pt.is_zero_approx())
            y_prev=y+pt.y
        var handle := D.handle_projection(t)
        ok = ok and (handle*seam).is_equal_approx(seam)
        ok = ok and (handle*shaft).normalized().is_equal_approx(shaft.normalized())
        ok = ok and handle.determinant()>.13
    ok = ok and peak<.35 and foot_peak<1.6 and U.support(0,156).x<-8
    print("stance at 240 Hz, samples=",ticks+1," knee peak=",peak," foot peak=",foot_peak," planted and aligned=",ok)
    quit(0 if ok else 1)
