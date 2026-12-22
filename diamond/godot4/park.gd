extends Node2D
func ellipse(p:Vector2, w:float,h:float,col:Color):
    draw_set_transform(p,0,Vector2(w,h))
    draw_circle(Vector2.ZERO,1,col)
    draw_set_transform(Vector2.ZERO)
func _draw():
    var rng := RandomNumberGenerator.new()
    rng.seed = 279
    draw_rect(Rect2(0,0,1280,190),Color("14263e"))
    var palette := ["b9d8d0","e05b43","205180","faaf45","4985ac","2b3e56"]
    for j in 7:
        for i in 100:
            var point := Vector2(i*13+6*(j%2),12+j*12+rng.randi_range(-2,2))
            draw_rect(Rect2(point,Vector2(10,8)),Color(palette[rng.randi_range(0,5)]))
            draw_circle(point+Vector2(5,-2),3,Color("ce9979"))
            draw_line(point+Vector2(1,-5),point+Vector2(8,-5),Color("11223f"),3)
    draw_rect(Rect2(0,94,1280,36),Color("0c3644"))
    draw_line(Vector2(0,93),Vector2(1280,93),Color("fdb855"),5)
    for i in 37:
        draw_line(Vector2(i*36,96),Vector2(i*36,130),Color("124550"),2)
    draw_rect(Rect2(0,130,1280,590),Color("147253"))
    for i in range(-9,10,2):
        var x := i*64
        draw_colored_polygon(PackedVector2Array([Vector2(640+x,130),Vector2(704+x,130),Vector2(940+x*4.6875,720),Vector2(640+x*4.6875,720)]),Color("17805a"))
    var dirt := Color("ab5537")
    ellipse(Vector2(640,198),570,54,dirt)
    ellipse(Vector2(640,235),480,57,Color("15805b"))
    ellipse(Vector2(640,284),137,24,dirt)
    ellipse(Vector2(640,284),130,20,Color("d4854e"))
    ellipse(Vector2(640,637),604,230,dirt)
    ellipse(Vector2(640,637),590,221,Color("c77a4f"))
    for i in 2800:
        var a:=rng.randf()*TAU
        var r:=sqrt(rng.randf())
        var pt:=Vector2(640+cos(a)*588*r,637+sin(a)*218*r)
        draw_rect(Rect2(pt,Vector2(rng.randf_range(1,5),2)),Color("65302438") if i%2 else Color("ffe69d42"))
    for s in [-1,1]:
        draw_line(Vector2(640,538),Vector2(640+720*s,171),Color("ffeac7"),6)
        var edge:=PackedVector2Array([Vector2(640+s*84,466),Vector2(640+s*259,466),Vector2(640+s*359,655),Vector2(640+s*127,655),Vector2(640+s*84,466)])
        draw_polyline(edge,Color("ffebc9"),4)
    draw_colored_polygon(PackedVector2Array([Vector2(591,514),Vector2(689,514),Vector2(692,538),Vector2(640,562),Vector2(588,538)]),Color("fff5e2"))
