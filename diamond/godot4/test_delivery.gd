extends SceneTree
const D = preload("res://delivery.gd")

func _init():
    var old_ankle := D.ankle_path(0)
    var old_knee := D.knee_path(0)
    var thigh := D.HIP.distance_to(D.KNEE)
    var peak := 0.0
    var ok := old_ankle.distance_to(Vector2(83,159))<2.0
    for n in range(1,27):
        var t := minf(D.HANDOFF,n/240.0)
        var foot := D.ankle_path(t)
        var knee := D.knee_path(t)
        var speed := old_ankle.distance_to(foot)
        peak=maxf(speed,peak)
        ok=ok and speed<5.0 and knee.distance_to(old_knee)<1.0
        ok=ok and absf(D.HIP.distance_to(knee)-thigh)<.001
        ok=ok and knee.y<=old_knee.y+.001 and foot.y<170.0
        ok=ok and knee.distance_to(foot)<=D.KNEE.distance_to(D.ANKLE)+.001
        old_ankle=foot
        old_knee=knee
    ok=ok and old_knee.distance_to(D.KNEE)<.001 and old_ankle.distance_to(D.ANKLE)<.001
    print("delivery 240 Hz peak ankle delta=",peak," pass=",ok)
    quit(0 if ok else 1)
