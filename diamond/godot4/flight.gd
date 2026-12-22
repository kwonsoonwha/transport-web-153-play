extends RefCounted
# Match diamond/physics.js in metres, in a right-handed plate coordinate system.
const DT := 1.0 / 240.0
const SPEED := [151,137,119,127,145,143,133,129,147,124]
const SIDE := [38,-155,-105,105,-87,153,22,-252,129,-67]
const TOP := [195,-35,-210,42,105,-42,-142,4,94,-246]
var velocity: Vector3
var pos: Vector3
var top: float
var side: float
var duration: float
var path := PackedVector3Array()

func advance(d: float) -> void:
    var v := velocity
    var drag := .00545 * v.length()
    var lift := .00082
    var sign_y := -1.0 if v.y < 0 else 1.0
    velocity += d * (Vector3(lift*side*absf(v.y), -lift*sign_y*(top*v.z+side*v.x), -9.81+lift*top*absf(v.y)) - v*drag)
    top *= 1.0 - d*.065
    side *= 1.0 - d*.065
    pos += d*.5*(v+velocity)

func aim(kind: int, target: Vector2, origin := Vector3(-.37,16.78,1.88), boost := 0.0) -> void:
    var launch := Vector3(0,-(SPEED[kind]+boost)/3.6,0)
    for pass_id in 6:
        top = TOP[kind]
        side = SIDE[kind]
        pos = origin
        velocity = launch
        path.clear()
        path.append(pos)
        while pos.y > 0.0 and path.size() < 241:
            advance(DT)
            path.append(pos)
        var a := path[-2]
        var f := a.y/(a.y-pos.y)
        var cross_at := a.lerp(pos,f)
        duration = (path.size()-2+f)*DT
        if pass_id == 5:
            break
        launch.x += (target.x-cross_at.x)/duration
        launch.z += (target.y-cross_at.z)/duration
    while pos.y > -2.0 and path.size() < 300:
        advance(DT)
        path.append(pos)

func sample(t: float) -> Vector3:
    var k := clampf(t/DT,0,path.size()-1)
    var n := mini(int(k),path.size()-2)
    return path[n].lerp(path[n+1],k-n)
