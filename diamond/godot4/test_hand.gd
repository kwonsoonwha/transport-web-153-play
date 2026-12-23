extends SceneTree

const R = preload("res://receive.gd")
const S = preload("res://mitt_surface.gd")
const H = preload("res://hand_rig.gd")

func _init():
    var surface := S.new(null)
    var errors := 0
    var length_error := 0.0
    var maximum := 0.0
    var last := PackedVector3Array()
    var activated := {}
    var rise := false
    var apertures := PackedFloat32Array()
    for tick in range(-48,81):
        var t := tick/240.0
        surface.shape(R.fold(t,true),t,true)
        var hand := surface.hand
        for d in 5:
            var root := 4*d
            for j in (2 if d==4 else 3):
                var k := root+j
                var span := hand.nodes[k].distance_to(hand.nodes[k+1])
                length_error=maxf(length_error,absf(span-H.SPAN[d][j]))
                if tick>0 and hand.bends[3*d+j]>.1:
                    activated[3*d+j]=true
                if last.size():
                    maximum=maxf(maximum,last[k+1].distance_to(hand.nodes[k+1]))
        if tick==0:
            for angle in hand.bends:
                if not is_zero_approx(angle):errors+=1
        if tick==10:
            rise=hand.grip[0]>hand.grip[1] and hand.grip[1]>hand.grip[2] and hand.grip[2]>hand.grip[3] and hand.grip[3]>hand.grip[4]
        if tick in [-24,0,12,30]:
            apertures.append(surface.points[S.N*10+22].x-surface.points[S.N*10+2].x)
        last=hand.nodes.duplicate()
    if not rise or activated.size()!=14 or maximum>2.0 or length_error>.0001:errors+=1
    if apertures[0]>=apertures[1]-2 or apertures[2]>=apertures[1]-1 or apertures[3]>=apertures[2]-2:errors+=1
    for tick in 81:
        var t := tick/240.0
        surface.shape(R.fold(t,false),t,false)
        for angle in surface.hand.bends:
            if not is_zero_approx(angle):errors+=1
    print("hinges=",activated.size()," stagger=",rise," max length error=",length_error," max step=",maximum," width=",apertures," failures=",errors)
    quit(1 if errors else 0)
