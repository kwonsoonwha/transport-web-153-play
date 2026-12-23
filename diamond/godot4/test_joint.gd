extends SceneTree

const R = preload("res://receive.gd")
const CLOSE := .108
var failures := 0

func check(ok:bool):
    if not ok:
        failures += 1

func _init():
    var peak := 0.0
    var wrist_peak := 0.0
    var prev := Vector2.ZERO
    var last := Vector2.ZERO
    for tick in range(-360,97):
        var t := tick/240.0
        var pose := R.motion(t,CLOSE)
        var grip := pose*(R.CUFF-R.POCKET)
        var joint := R.elbow(grip)
        check(absf(joint.distance_to(R.SHOULDER)-R.UPPER)<.001)
        check(absf(joint.distance_to(grip)-R.LOWER)<.001)
        # The cuff has to face the elbow throughout the lift. A flipped
        # hand can track the exact same wrist path with a broken silhouette.
        var direction := (grip-pose.origin).normalized()
        check(direction.dot((joint-grip).normalized())>.45)
        if tick>-360:
            peak=maxf(peak,joint.distance_to(prev))
            wrist_peak=maxf(wrist_peak,grip.distance_to(last))
        prev=joint
        last=grip
        if t<=0: check(R.fold(t,true)==R.fold(t,false))
        if t>=0: check(R.fold(t,false)==Vector2.ZERO)
    check(peak<2.0 and wrist_peak<2.0)
    check(R.motion(0,CLOSE).origin.is_equal_approx(R.POCKET))
    check(R.motion(CLOSE,CLOSE).origin.is_equal_approx(Vector2(153.5,94)))
    check(R.fold(.012,true).x>0 and R.fold(.012,true).y==0)
    check(R.fold(.090,true).x>.3 and R.fold(.090,true).y<-.3)
    print("joint 457 samples peak elbow=",peak," wrist=",wrist_peak," failures=",failures)
    quit(1 if failures else 0)
