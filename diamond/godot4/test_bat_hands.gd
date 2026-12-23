extends SceneTree
const Rig=preload("res://bat_hands.gd")
func _init():
    var h:=Rig.new()
    var tex:=ImageTexture.create_from_image(Image.create(256,256,false,Image.FORMAT_RGBA8))
    var errors:=0
    var active:={}
    var least:=INF
    var peak:=0.0
    var peak_step:=0.0
    for id in 9:
        h.bind(id,tex,Vector2.ZERO)
        var prev:=PackedVector2Array()
        for tick in range(-86,126,3):
            h.pitch_time=tick*.01
            h.update()
            for k in 28:
                if h.angles[k]>.5:active[k]=true
            for i in h.pos.size():
                var orig:=h.uv[i]*256.0
                if (orig.x==h.region.position.x or orig.y==h.region.position.y or orig.x==h.region.end.x or orig.y==h.region.end.y) and not orig.is_equal_approx(h.pos[i]):errors+=1
                peak=maxf(peak,orig.distance_to(h.pos[i]))
                if prev.size():peak_step=maxf(peak_step,prev[i].distance_to(h.pos[i]))
            for k in range(0,h.tris.size(),3):
                var a:=h.pos[h.tris[k]]
                var b:=h.pos[h.tris[k+1]]
                var c:=h.pos[h.tris[k+2]]
                least=minf(least,(b-a).cross(c-a))
            prev=h.pos.duplicate()
    if least<=.01 or peak<1.0 or active.size()!=28:errors+=1
    print("bat hands hinges=",active.size()," area=",least," peak=",peak," step30ms=",peak_step," failures=",errors)
    quit(1 if errors else 0)

