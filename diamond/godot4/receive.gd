extends RefCounted
# All paths below are in the original PixelLab catch cel. Keep a single source
# for the sleeve, palm, thumb, lacing and bare hand during approach and recoil.
const D = preload("res://delivery.gd")
const POCKET := Vector2(168,82)
const SHOULDER := Vector2(135,102)
const ELBOW := Vector2(166,102)
const FREE_ELBOW := Vector2(58,114)
const WRIST := Vector2(47,132)
var body: Texture2D
var sleeve: Texture2D
var mitt: Texture2D
var pad: Texture2D
var free_arm: Texture2D
var fist: Texture2D
var fingers: Texture2D
var elbow_cap: Texture2D

func _init(cel:Image,closed:Image):
    # The low elbow is hidden by the jersey in the extension cel. Reuse the
    # rounded compression sleeve below the cuff in the bent-arm cel.
    elbow_cap = D.cut(closed,[Vector2(143,124),Vector2(153,120),Vector2(158,111),
        Vector2(168,111),Vector2(168,130),Vector2(143,130)],false)
    sleeve = D.cut(cel,[Vector2(130,90),Vector2(145,89),Vector2(158,94),Vector2(161,102),
        Vector2(157,116),Vector2(144,116),Vector2(130,107)],false)
    mitt = D.cut(cel,[Vector2(149,60),Vector2(190,60),Vector2(190,116),Vector2(159,112),
        Vector2(160,102),Vector2(158,95),Vector2(149,92)],false)
    pad = D.cut(cel,[Vector2(173,71),Vector2(186,70),Vector2(186,93),
        Vector2(178,94),Vector2(173,88),Vector2(175,81)],false)
    cel.fill_rect(Rect2i(145,60,45,56),Color.TRANSPARENT)
    cel.fill_rect(Rect2i(142,90,3,25),Color.TRANSPARENT)
    # Keep the band under the heel of the hand. The middle and ring fingers
    # close separately from the outside of the fist.
    fingers=D.cut(cel,[Vector2(42,142),Vector2(45,139),Vector2(51,140),
        Vector2(52,146),Vector2(43,148)],false)
    fist=D.cut(cel,[Vector2(41,129),Vector2(54,132),Vector2(56,142),
        Vector2(52,149),Vector2(34,149),Vector2(34,136)],false)
    free_arm=D.cut(cel,[Vector2(40,133),Vector2(42,114),Vector2(53,105),
        Vector2(66,111),Vector2(66,121),Vector2(54,135)],false)
    for y in range(111,149):
        for x in range(32,66):
            if y>=118 or x <= 53+(y-111)*1.24:
                if x<56 or y<129:
                    cel.set_pixel(x,y,Color.TRANSPARENT)
    body=ImageTexture.create_from_image(cel)

static func motion(age:float,duration:float)->Transform2D:
    var u := smoothstep(0,duration,age)
    var extend := 1.0-smoothstep(-.154,-.021,age)
    var center := POCKET.lerp(Vector2(153.5,94),u)
    center += Vector2(-12,17)*extend+Vector2(-1.0,2.0)*sin(PI*u)
    return Transform2D(-.19*u+.24*extend,center)

# Narrow highlights follow the raised seams of the original leather.
static func stitch(c:Node2D,p:Vector2,q:Vector2):
    c.draw_line(p,q,Color("40180d"),1.55)
    c.draw_line(p+Vector2(0,-.35),q+Vector2(0,-.35),Color("ffc46c"),.59)

func render(c:Node2D,camera:Transform2D,hand:Transform2D,age:float,secured:bool,ball:Vector2):
    var close := smoothstep(.005,.093,age) if secured else 0.0
    var flex := sin(PI*smoothstep(0,.12,age)) if secured else 0.0
    var brace := smoothstep(-.145,-.018,age)-smoothstep(.055,.3,age)
    var pull := smoothstep(.014,.143,age) if secured else 0.0
    var rear := Transform2D(.13*brace+.36*pull,FREE_ELBOW)
    var wrist := rear*(WRIST-FREE_ELBOW)
    var knuckles := Transform2D(.24*brace-.17*pull,wrist)
    c.draw_set_transform_matrix(camera*rear)
    c.draw_texture(free_arm,-FREE_ELBOW)
    c.draw_set_transform_matrix(camera*knuckles)
    c.draw_texture(fist,-WRIST)
    c.draw_texture(fingers,-WRIST+Vector2(-.42,-.85)*brace)
    for i in 3:
        var p:=Vector2(-2+i*2.9,11-.65*i)-Vector2(.42,.85)*brace
        c.draw_line(p,p+Vector2(.45,-1.8),Color("6e291e"),.81)
        c.draw_line(p+Vector2(.9,-1.2),p+Vector2(1.45,-2.7),Color("ffbe86"),.75)
    c.draw_line(Vector2(-6.1,7.4),Vector2(-3.55,5.5),Color("ffdfac"),1.0)
    c.draw_line(Vector2(-3.6,-4),Vector2(4.3,.2),Color("ff625491"),.86)
    c.draw_set_transform_matrix(camera)
    c.draw_texture(body,Vector2.ZERO)
    var joint := hand*(ELBOW-POCKET)
    var axis := joint-SHOULDER
    var contraction := 1.0-.115*close
    var leather := camera*hand*Transform2D(0,Vector2(contraction,1-.055*flex),0,Vector2.ZERO)
    c.draw_set_transform_matrix(leather)
    c.draw_texture(mitt,-POCKET)
    # The hinge darkens under load. Keep the laces on the outer roll.
    for j in range(5,0,-1):
        c.draw_circle(Vector2(0,.2),2.2+j*.91,Color(.13,.035,.01,.17+.02*close))
    for i in 7:
        var a := -2.8+.31*i
        var p := Vector2(0,1)+Vector2.from_angle(a)*Vector2(13,12.4)
        stitch(c,p,p+Vector2.from_angle(a+.63)*1.65)
    for x in [-8,-4,4]:
        var p:=Vector2(x,-10)
        c.draw_line(p,p+Vector2(-.6,5.4),Color("632709c5"),.92)
        c.draw_line(p+Vector2(.8,.45),p+Vector2(.1,5.2),Color("ffa740"),.72)
    for i in 4:
        stitch(c,Vector2(-9.8+i*2.45,4.6+i*.59),Vector2(-8.1+i*2.45,4.2+i*.59))
    # Ball stays full size. The rising leather progressively occludes the
    # silhouette rather than scaling the baseball down to a white dot.
    if secured:
        var local := leather.affine_inverse()*ball
        var sink := smoothstep(0,.066,age)
        var center := local+Vector2(0,1.8*sink)
        var r := 5.8
        var opening := lerpf(20.0,3.85,sink)
        for j in range(-11,12):
            var y := j*.5
            var half := sqrt(r*r-y*y)
            var band := center.y+y+.71
            if absf(band)>=opening:continue
            var lip := sqrt(opening*opening-band*band)
            var left := maxf(center.x-half,-lip)
            var right := minf(center.x+half,lip)
            if left>=right:continue
            var shade := smoothstep(-3.0,5.0,y)*.24+sink*.09
            c.draw_rect(Rect2(left,center.y+y,right-left,.61),Color("fffaf1").lerp(Color("43628a"),shade*1.89))
            var edge := minf(1.2,(right-left)*.5)
            c.draw_rect(Rect2(left,center.y+y,edge,.61),Color(.21,.12,.11,.14+sink*.42))
            c.draw_rect(Rect2(right-edge,center.y+y,edge,.61),Color(.21,.12,.11,.08+sink*.41))
            if j%4==0:
                var seam := center.x+2.3-y*y*.085
                if seam>left+.4 and seam<right-.55:
                    c.draw_line(Vector2(seam-.3,center.y+y),Vector2(seam+.45,center.y+y-.45),Color("b93e34"),.68)
    var hinge := Vector2(10,8)
    var thumb := Transform2D(-.21*close,hinge-Vector2(1.80,.1)*close)
    c.draw_set_transform_matrix(leather*thumb)
    c.draw_texture(pad,-POCKET-hinge)
    for i in 4:
        stitch(c,Vector2(1.8,-13+i*2.5),Vector2(3.4,-12.1+i*2.5))
    c.draw_set_transform_matrix(camera*Transform2D(-.08*close,joint))
    c.draw_texture(elbow_cap,Vector2(-156,-120))
    var upper := Transform2D(axis.angle(),Vector2(axis.length()/31,1),0,SHOULDER)
    c.draw_set_transform_matrix(camera*upper)
    c.draw_texture(sleeve,-SHOULDER)
    c.draw_set_transform(Vector2.ZERO)
