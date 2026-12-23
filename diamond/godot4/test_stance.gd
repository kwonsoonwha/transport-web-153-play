extends SceneTree
const U = preload("res://unwind.gd")
const D = preload("res://delivery.gd")

func _init():
    var ok := true
    var peak := 0.0
    var foot_peak := 0.0
    # Sample the actual transition, including both sides of the old cut.
    var landing_peak:=0.0
    var seam_peak:=0.0
    var toe:=Vector2(118,196)
    var heel:=Vector2(95,185)
    var sole:=toe.distance_to(heel)
    var last_toe:=U.landing_point(U.LIFT,toe,true)
    for i in range(1,ceili((U.LAND-U.LIFT)*240)+2):
        var at:=U.LIFT+i/240.0
        var next:=U.landing_point(at,toe,true)
        landing_peak=maxf(landing_peak,last_toe.distance_to(next))
        last_toe=next
        ok=ok and absf(sole-next.distance_to(U.landing_point(at,heel,true)))<.05
        ok=ok and U.landing_point(at,Vector2(140,191),false).is_equal_approx(Vector2(158,192))
        for x in [73,166]:
            var p:=Vector2(x,147)
            ok=ok and U.landing_point(at,p,true).is_equal_approx(U.landing_point(at,p,false))
    for side in [true,false]:
        for point in [heel,toe,U.KNEE,Vector2(140,191)]:
            seam_peak=maxf(seam_peak,U.landing_point(U.LAND-.00001,point,side).distance_to(U.landing_point(U.LAND,point,side)))
    print("landing peak=",landing_peak," handoff error=",seam_peak)
    ok=ok and landing_peak<2.5 and seam_peak<.01
    var last := U.support(0,156)
    var ticks := ceili(.278*240)
    var old_tip:=U.drive_bat(0)*U.TIP
    var last_angle:=0.0
    for i in range(ticks+1):
        var t := minf(i/(.278*240),1.0)
        var shift := U.support(t,156)
        peak=maxf(peak,last.distance_to(shift))
        last=shift
        for near_side in [true,false]:
            for foot in [Vector2(95,185),Vector2(118,196),Vector2(137,188)]:
                var cleat := U.leg_point(t,foot,near_side)
                if near_side and t>=.32 or not near_side and t<=.32:
                    var planted:Vector2 = foot if near_side else foot+Vector2(18,1)
                    ok = ok and cleat.is_equal_approx(planted)
                var preceding := U.leg_point(maxf(0,t-1.0/(.278*240)),foot,near_side)
                foot_peak=maxf(foot_peak,cleat.distance_to(preceding))
                if t==1:ok=ok and cleat.is_equal_approx(foot)
        var y_prev := -INF
        for y in [65,94,127,156,179,202]:
            var pt := U.support(t,y)
            ok = ok and y+pt.y>y_prev and (t<1 or pt.is_zero_approx())
            y_prev=y+pt.y
        var next_tip:=U.drive_bat(t)*U.TIP
        ok=ok and next_tip.x>=old_tip.x-.01
        if i==0:ok=ok and next_tip.y<70
        if i==ticks:ok=ok and next_tip.y>140 and next_tip.x>145
        old_tip=next_tip
        var frame:=U.finish_bat(.055+.164*t)
        var barrel:=frame*U.TIP-frame*U.REST
        var knob:=frame*U.KNOB-frame*U.REST
        ok=ok and knob.length()<20 and barrel.length()>64 and knob.normalized().dot(barrel.normalized())<-.99
        ok=ok and barrel.angle()<last_angle
        last_angle=barrel.angle()
        if i==0:ok=ok and barrel.x>80
        if i==ticks:ok=ok and barrel.x< -75 and barrel.y< -32
        for f in [U.turn_bat(t),U.balance_bat(t)]:
            ok=ok and (f*U.REST).distance_to(f*U.KNOB)<20 and (f*U.TIP).x<(f*U.REST).x
    for pt in [U.TIP,U.KNOB,U.REST]:
        ok=ok and (U.finish_bat(.219)*pt).distance_to(U.turn_bat(0)*pt)<.01
        ok=ok and (U.turn_bat(1)*pt).distance_to(U.balance_bat(0)*pt)<.01
    ok = ok and peak<.35 and foot_peak<1.6 and U.support(0,156).x<-8
    print("stance at 240 Hz, samples=",ticks+1," knee peak=",peak," foot peak=",foot_peak," planted and aligned=",ok)
    quit(0 if ok else 1)
