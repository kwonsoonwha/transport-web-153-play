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
    # Sweep both extreme targets through the crouch. Two triangles per
    # grid cell follow exactly the diagonal used in the renderer.
    var smallest:=INF
    var samples:=0
    for step in range(-10,11):
        var shift:=step*3.125
        for phase in 21:
            var down:float=-7.5+phase*.5
            var pose:=Transform2D(-.044*sin(PI*phase/20.0),Vector2(110,133+down))*Transform2D(0,Vector2(-110,-133))
            var points:=PackedVector2Array()
            for y in R.ROWS:
                for x in R.COLS:
                    var source:=Vector2(x,y)
                    var p:=R.stance_point(source,shift,pose)
                    if y>=171:check(p==source)
                    if y<=98:check(p.is_equal_approx(pose*source+Vector2(shift,0)))
                    points.append(p)
                    if x==0 or y==0:continue
                    var n:=points.size()-1
                    var a:=points[n-R.COLS.size()-1]
                    var b:=points[n-R.COLS.size()]
                    var c:=points[n-1]
                    smallest=minf(smallest,minf((b-a).cross(c-a),(c-p).cross(b-p)))
            samples+=1
    check(smallest>0)
    check(R.stance_point(Vector2(110,133),31.25,Transform2D.IDENTITY).x>120)
    print("stance poses=",samples," min cross=",smallest," failures=",failures)
    quit(1 if failures else 0)
