extends RefCounted

# One static pass in the stadium's cached viewport. All dimensions are in
# camera pixels. The rubber, scuffs and batter's boxes share the players' marks.
const HOME := Vector2(640,562)
const RUBBER := Vector2(640,284)

static func patch(c:Node2D, p:Vector2, size:Vector2, color:Color, tilt:=0.0):
    c.draw_set_transform(p,tilt,size)
    c.draw_circle(Vector2.ZERO,1,color)
    c.draw_set_transform(Vector2.ZERO)

static func gradient(c:Node2D, y:float, end:float, top:Color, bottom:Color):
    c.draw_polygon(PackedVector2Array([Vector2(0,y),Vector2(1280,y),Vector2(1280,end),Vector2(0,end)]),
        PackedColorArray([top,top,bottom,bottom]))

static func clay(c:Node2D, rng:RandomNumberGenerator, center:Vector2, r:Vector2, grains:int):
    patch(c,center+Vector2(0,2),r+Vector2(3,2),Color("132c3485"))
    patch(c,center,r,Color("91482f"))
    patch(c,center-Vector2(0,1),r*.98,Color("bb6037"))
    patch(c,center-Vector2(0,r.y*.05),r*.94,Color("ca7443"))
    for j in 10:
        patch(c,center-Vector2(0,r.y*.07),r*(.9-.064*j),Color("f6a56313"))
    # Concentric rake strokes follow the oval in perspective.
    for i in 24:
        var a := rng.randf_range(0,TAU)
        var radius := rng.randf_range(.5,.99)
        var pts := PackedVector2Array()
        for j in 9:
            pts.append(center+Vector2.from_angle(a+j*.05)*r*radius)
        c.draw_polyline(pts,Color("6a30151c") if i%2 else Color("fff1b624"),1.0)
    for i in grains:
        var pt := center+r*Vector2.from_angle(rng.randf()*TAU)*sqrt(rng.randf())
        c.draw_rect(Rect2(pt,Vector2(rng.randf_range(1,4),1 if i%3 else 2)),Color("672e2345") if i%2 else Color("fff1c040"))

static func scuff(c:Node2D, rng:RandomNumberGenerator, p:Vector2, radius:Vector2, tilt:float):
    patch(c,p,radius,Color("913c242c"),tilt)
    patch(c,p,radius*.69,Color("622a1f32"),tilt)
    for j in 17:
        var point := p+(Vector2.from_angle(rng.randf()*TAU)*radius*rng.randf()).rotated(tilt)
        var d := Vector2.from_angle(tilt+rng.randf_range(-.17,.17))*radius.x*rng.randf_range(.07,.51)
        c.draw_line(point,point+d,Color("632c1d57"),2)
        c.draw_line(point+Vector2.DOWN*2,point+d+Vector2.DOWN*2,Color("ffbf723e"),1)
    for x in [-.32,-.12,.24,.41]:
        for y in [-.35,.35]:
            var toe := p+(radius*Vector2(x,y)).rotated(tilt)
            c.draw_rect(Rect2(toe,Vector2(4,2)),Color("5f271e60"))

static func chalk(c:Node2D, rng:RandomNumberGenerator, a:Vector2, b:Vector2, width:float):
    var normal := (b-a).normalized().orthogonal()
    c.draw_line(a,b,Color("ead3ad6a"),width+2)
    c.draw_line(a,b,Color("fff3ceee"),width)
    for j in int(a.distance_to(b)*.27):
        var pos := a.lerp(b,rng.randf())+normal*rng.randf_range(-width,width)
        c.draw_rect(Rect2(pos,Vector2(rng.randf_range(1,4),2)),Color("9f673779") if j%3 else Color("fff9ce96"))

static func bag(c:Node2D, p:Vector2, s:float, depth:float):
    var a := Vector2(-s*.96,-.45)*depth
    var b := Vector2(s*1.35,-.21)*depth
    var v := Vector2.DOWN*depth*.17
    var side := PackedVector2Array([p,p+a,p+a+v,p+v,p+b+v,p+b])
    c.draw_colored_polygon(side,Color("955639"))
    c.draw_colored_polygon(PackedVector2Array([p,p+a,p+a+b,p+b]),Color("ffebc8"))
    c.draw_line(p+a,p+a+b,Color("fffbe4"),2)
    c.draw_line(p+a,p,Color("dfbf95"),1)
    c.draw_line(p+v,p+b+v,Color("c4966e"),2)

static func paint(c:Node2D):
    var rng := RandomNumberGenerator.new()
    rng.seed = 284
    # Short warning track, then crossed mower passes under the light banks.
    gradient(c,158,170,Color("452e29"),Color("a75b36"))
    gradient(c,167,720,Color("0c624e"),Color("1a8151"))
    for i in range(-12,12,2):
        var x := float(i)*64
        c.draw_colored_polygon(PackedVector2Array([
            Vector2(638+x,167),Vector2(702+x,167),Vector2(640+(x+64)*4.35,720),Vector2(640+x*4.35,720)]),Color("72cb5c39"))
    for y in [172,185,204,231,269,321,389,477,593]:
        gradient(c,y,y+(y-145)*.2,Color("a9e98516"),Color("79d76e0e"))
    for i in 1700:
        var pt := Vector2(rng.randf()*1280,rng.randf_range(167,670))
        c.draw_rect(Rect2(pt,Vector2(1+pt.y*.007,1)),Color("ecff9c26") if i%2 else Color("0b273f2e"))
    # Back of the infield. The two curved boundaries leave the mound on turf.
    var strip := PackedVector2Array()
    for i in range(-36,37):
        var t := i/36.0
        strip.append(Vector2(640+565*t,192+86*t*t))
    var rim := strip.duplicate()
    for i in range(36,-37,-1):
        var t := i/36.0
        strip.append(Vector2(640+510*t,228+78*t*t))
    c.draw_colored_polygon(strip,Color("b96539"))
    c.draw_polyline(rim,Color("874730"),3)
    c.draw_polyline(rim,Color("faac655a"),1)
    for i in 710:
        var x := rng.randf_range(-532,532)
        var y := 196+81*pow(x/540,2)+rng.randf()*25
        c.draw_rect(Rect2(640+x,y,rng.randf_range(1,5),1),Color("ffe1a037") if i%2 else Color("692e203f"))
    # Broad pool of warm light around the infield, cool falloff at the sides.
    for s:int in [-1,1]:
        var x := 640.0+s*640
        var color := Color("051c344d")
        var clear := Color("051c3400")
        c.draw_polygon(PackedVector2Array([Vector2(x,158),Vector2(x,720),Vector2(640+s*150,720),Vector2(640+s*350,158)]),PackedColorArray([color,color,clear,clear]))
        patch(c,Vector2(640+s*510,294),Vector2(78,27),Color("b96539"))
        patch(c,Vector2(640+s*510,294),Vector2(69,21),Color("d47d47"))
        scuff(c,rng,Vector2(640+s*498,299),Vector2(46,9),-.35*s)
    patch(c,Vector2(640,224),Vector2(50,11),Color("bc693a"))
    bag(c,Vector2(640,226),1,13)
    clay(c,rng,RUBBER,Vector2(144,25),315)
    c.draw_rect(Rect2(607,277,66,6),Color("8d482b"))
    c.draw_rect(Rect2(608,277,64,4),Color("e0b78b"))
    scuff(c,rng,Vector2(638,291),Vector2(38,5),.03)
    # Rosin bag on the rear slope, kept well clear of the release silhouette.
    patch(c,Vector2(729,278),Vector2(13,3),Color("71372b81"))
    c.draw_colored_polygon(PackedVector2Array([Vector2(718,276),Vector2(721,272),Vector2(732,273),Vector2(737,277),Vector2(723,278)]),Color("d5bf96"))
    c.draw_line(Vector2(722,273),Vector2(731,274),Color("f7e7bf"),2)
    clay(c,rng,Vector2(640,643),Vector2(588,230),2600)
    for s:int in [-1,1]:
        # The foul stripe meets the outside corner of the base.
        var corner := Vector2(640+s*520,301)
        var ray := (corner-HOME).normalized()
        chalk(c,rng,HOME+ray*227,corner+ray*180,5)
        bag(c,corner+Vector2(-s*27,4.2),s,20)
        var front := Vector2(640+s*84,464)
        var back := Vector2(640+s*129,658)
        var outer := Vector2(640+s*260,464)
        var rear := Vector2(640+s*355,658)
        chalk(c,rng,front,outer,5)
        chalk(c,rng,front,back,5)
        chalk(c,rng,outer,rear,5)
        scuff(c,rng,Vector2(640+s*194,543),Vector2(60,19),.21*s)
        scuff(c,rng,Vector2(640+s*259,581),Vector2(68,22),-.25*s)
    scuff(c,rng,Vector2(724,610),Vector2(87,20),.12)
    var plate := PackedVector2Array([Vector2(591,514),Vector2(689,514),Vector2(692,538),HOME,Vector2(588,538)])
    c.draw_polyline(PackedVector2Array([plate[1],plate[2],plate[3],plate[4],plate[0]]),Color("87452b"),7)
    c.draw_colored_polygon(plate,Color("ffedce"))
    c.draw_line(plate[0],plate[1],Color("fffadf"),3)
    for j in 31:
        c.draw_rect(Rect2(591+rng.randf()*97,514+rng.randf()*21,3,2),Color("ba733e30"))
    c.draw_set_transform(Vector2.ZERO)
