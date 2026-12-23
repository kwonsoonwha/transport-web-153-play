extends RefCounted

# The eight PixelLab wind-up drawings turn the back of the mitt from the
# chest to the throwing side. Keep the painted cuff anchored to each wrist.
const D := preload("res://delivery.gd")
const WRIST := [Vector2(136,94),Vector2(132,95),Vector2(128,96),Vector2(127,92),
    Vector2(129,89),Vector2(132,90),Vector2(150,101),D.CUFF]
const TIP := [Vector2(113,80),Vector2(109,82),Vector2(102,85),Vector2(100,90),
    Vector2(102,88),Vector2(106,88),Vector2(126,92),Vector2(146,128)]
const OUTLINE := [
    [107,89,110,81,116,72,121,70,128,73,135,81,139,94,135,101,126,103,110,95],
    [102,96,103,86,109,76,114,73,119,74,129,80,135,94,131,102,123,105,111,102],
    [97,94,98,80,103,76,111,75,121,80,129,90,130,97,124,104,115,105,99,101],
    [96,80,99,77,110,78,120,81,127,86,129,94,125,100,118,103,99,103,96,99],
    [98,78,104,76,115,76,123,79,131,86,130,95,119,100,100,100,98,96],
    [101,77,110,75,119,76,126,79,133,87,133,96,126,100,104,100,102,97],
    [121,104,124,92,127,82,132,81,138,84,145,90,151,100,150,106,144,112,132,110],
    [150,102,164,111,161,133,137,130,135,119,143,110]]
var bodies: Array[Texture2D] = []
var gloves: Array[D.PitchGlove] = []

func _init(sheet:Image):
    for k in 8:
        var frame := sheet.get_region(Rect2i((k+1)*256,0,256,256))
        var mask := PackedVector2Array()
        for j in range(0,OUTLINE[k].size(),2):
            mask.append(Vector2(OUTLINE[k][j],OUTLINE[k][j+1]))
        var hide := D.cut(frame,mask,true)
        # Expose a strip of the same jersey when the fingers fold inward.
        if k<7:
            var bound := Rect2i(mask[0],Vector2i.ONE)
            for p in mask: bound=bound.expand(Vector2i(p))
            for x in range(bound.position.x,bound.end.x):
                var cloth := frame.get_pixel(x,bound.end.y+1)
                if cloth.a<.5 or cloth.r<=cloth.b:continue
                for y in range(bound.position.y,bound.end.y):
                    if frame.get_pixel(x,y).a==0 and Geometry2D.is_point_in_polygon(Vector2(x+.5,y+.5),mask):
                        frame.set_pixel(x,y,cloth)
        bodies.append(ImageTexture.create_from_image(frame))
        gloves.append(D.PitchGlove.new(hide,WRIST[k],TIP[k],1.0 if k==7 else -1.0))

# Reuse the existing pitch glove's 14 hinges and its thumb lag. Drive a
# continuous squeeze, fan and re-grip across cel boundaries, landing at
# precisely the painted grip shared by the set and delivery.
static func phase(t:float)->float:
    if t<-.605:return .057*clampf((t+.69)/.085,0,1)
    if t<-.322:return lerpf(.51,.985,(t+.605)/.283)
    var close := clampf((t+.322)/.322,0,1)
    return lerpf(.985,1.338,close*(.66+.34*close*close*close))

func draw(c:Node2D,i:int,time:float):
    var k := i-1
    D.pose(c,bodies[k],D.PIVOT,D.PIVOT,0)
    c.draw_set_transform(D.MOUND+(WRIST[k]-D.PIVOT)*D.SCALE,0,Vector2.ONE*D.SCALE)
    gloves[k].draw(c,phase(time))
    c.draw_set_transform(Vector2.ZERO)
