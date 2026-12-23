extends RefCounted
# Local axes in the unmirrored PixelLab cel. x across the palm, y down,
# z out of the pocket. Each hinge rotates all more distal segments.
const SPAN := [Vector3(6,5,4),Vector3(7,6,5),Vector3(7,7,5),Vector3(7,6,5),Vector3(9,8,0)]
const BEND := [Vector3(.52,.58,.31),Vector3(.46,.56,.32),Vector3(.41,.51,.34),Vector3(.36,.48,.31),Vector3(.54,.64,0)]
const BASE := [-15.0,-11.0,-7.0,-3.0,12.0]
const DELAY := [0.0,.045,.092,.155,.04]
const SIDE := [.67,.57,.48,.39,-.64]
var nodes := PackedVector3Array()
var bends := PackedFloat32Array()
var grip := PackedFloat32Array()

func _init():
    nodes.resize(19)
    bends.resize(14)
    grip.resize(5)

func pose(fingers:float,thumb:float):
    for d in 5:
        var drive := thumb if d==4 else fingers
        var tilt:float = SIDE[d]
        var axis := Vector3(tilt,0,sqrt(1-tilt*tilt))
        var root := d*4
        nodes[root]=Vector3(BASE[d],7.0,0)
        var angle := 0.0
        var max_angle := 0.0
        for j in (2 if d==4 else 3):
            var wait:float = DELAY[d]+.095*j
            var progress := clampf((drive-wait)/(1.0-wait),0,1)
            var bend:float = BEND[d][j]*progress
            bends[d*3+j]=bend
            angle+=bend
            max_angle+=BEND[d][j]
            nodes[root+j+1]=nodes[root+j]+(axis*sin(angle)+Vector3.UP*cos(angle))*SPAN[d][j]
        # Palm-side compression is coupled to proximal and distal flexion.
        grip[d]=angle/max_angle

# Displacement at a material point measured from the fixed base, using
# arc length along the *rest* chain. No length scaling of the phalanges.
func offset(d:int,y:float)->Vector3:
    var root := 4*d
    var length := maxf(0,7.0-y)
    var p := nodes[root]
    for j in (2 if d==4 else 3):
        var size:float=SPAN[d][j]
        var u := minf(1.0,length/size)
        p+=(nodes[root+j+1]-nodes[root+j]+Vector3.DOWN*size)*u
        length-=size
        if length<=0:break
    return p-nodes[root]
