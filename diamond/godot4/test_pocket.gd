extends SceneTree

const Bullpen = preload("res://bullpen.gd")
const DT := 1.0/240.0
var failures := 0

func _init():
    call_deferred("drill")

func check(ok:bool, what:String):
    if not ok:
        failures += 1
        printerr(what)

func drill():
    var g: Bullpen = load("res://bullpen.tscn").instantiate()
    root.add_child(g)
    g.set_physics_process(false)
    var moving := 0
    var peak := 0.0
    var endpoint := (g.CLOSED-g.OPEN)*Vector2(-g.GLOVE_SCALE,g.GLOVE_SCALE)
    var sheet:Image = g.strips["catch"].get_image()
    check(sheet.get_pixel(6*256+170,81).b<.4,"False ball in open mitt")
    check(sheet.get_pixel(7*256+153,94).b>.6,"Seated ball missing")
    check(sheet.get_pixel(7*256+212,58).a<.01,"Duplicate flight ball")
    for kind in 10:
        g.prepare(kind)
        g.glove_target = 0
        g.glove_offset = 0
        g.fire()
        var impact := g.ball_at(g.caught_at)
        var before := g.ball_at(g.caught_at-DT)
        while g.time<g.caught_at:
            g.step(DT)
        check(g.secured and g.seated_ball(0).distance_to(impact)<.001,"Ball jumped at pocket entry")
        var previous := impact
        for n in range(1,ceili(g.CLOSE_TIME/DT)+1):
            var age := minf(g.CLOSE_TIME,n*DT)
            var pt := g.seated_ball(age)
            peak = maxf(peak,pt.distance_to(previous))
            previous = pt
        check(previous.distance_to(g.pocket()+endpoint)<.001,"Closed mitt alignment")
        var y := (impact.y-g.MITT.y)/g.POCKET_RADII.y
        var width := g.POCKET_RADII.x*sqrt(1-y*y)
        # Approach both edges from inside and outside. A judgment at the
        # end of the tick instead of the crossing would invert each result.
        for side in [-1.0,1.0]:
            for margin in [-.25,.25]:
                for tick in [DT,2*DT,4*DT]:
                    g.prepare(kind)
                    g.fire()
                    var direction:float = -side*signf(margin)
                    var at_cross:float = impact.x-g.MITT.x+side*(width+margin)
                    g.glove_target = 70*direction
                    g.glove_offset = at_cross-direction*g.SHIFT_SPEED*tick*.37
                    g.time = g.caught_at-tick*.37
                    check(g.ball_at(g.caught_at-DT).distance_to(before)<.001,"Pitch steered by glove")
                    g.step(tick)
                    check(g.secured==(margin<0),"Moving pocket edge %d %s %s %s" % [kind,side,margin,tick])
                    if margin>0:
                        check(g.loose.pos.y<-.59 and g.entry_offset==Vector2.ZERO,"Miss stuck to mitt")
                    moving+=1
    check(peak<4,"Excessive displacement between samples")
    print("pocket edge cases=",moving," max step px=",peak," failures=",failures)
    quit(0 if failures==0 else 1)
