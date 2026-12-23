extends SceneTree
const S = preload("res://settle.gd")
const F = preload("res://flight.gd")

func _init():
    var ok := S.heel(S.START).is_equal_approx(S.HEEL) and S.knee(S.START).is_equal_approx(S.KNEE)
    var peak := 0.0
    var last := S.heel(S.START)
    var last_knee := S.knee(S.START)
    for i in range(1,129):
        var t := S.START+i/240.0
        var ankle := S.heel(t)
        var knee := S.knee(t)
        peak = maxf(peak,last.distance_to(ankle))
        ok = ok and last_knee.distance_to(knee)<1.0 and ankle.y<186.0
        ok = ok and knee.distance_to(ankle)>20 and knee.distance_to(ankle)<30
        last = ankle
        last_knee = knee
    ok = ok and peak<2 and last.distance_to(Vector2(80,179))<5
    # At least one cleat stays on the dirt while the other one steps back.
    for i in range(170,324):
        var t := i/240.0
        var a := S.step_offset(t,0)
        var b := S.step_offset(t,1)
        ok = ok and (a.is_equal_approx(Vector2(-9,8)) or b.is_zero_approx())
        ok = ok and a.distance_to(S.step_offset(t+F.DT,0))<.8 and b.distance_to(S.step_offset(t+F.DT,1))<.8
    for kind in 10:
        var pitch := F.new()
        pitch.aim(kind,Vector2(0,1))
        ok = ok and pitch.duration+1.15>S.END
    print("settle 240 Hz peak ankle=",peak," landing=",last," pass=",ok)
    quit(0 if ok else 1)
