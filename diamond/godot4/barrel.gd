extends RefCounted
# The PixelLab barrel emerges from behind the right sleeve. Its projection
# shortens as the bat turns towards and away from the camera. The hands and
# knob are occluded by the torso except for the small cap behind the left arm.
const AXIS := Vector2(141,93)
const CUT := 146
const FINISH := .055
const ENTRY := .25
var jersey: Texture2D
var wood: Texture2D
var knob: Texture2D

func _init(atlas:Image):
    var cel := atlas.get_region(Rect2i(7*256,0,256,256))
    var bat := Image.create(256,256,false,Image.FORMAT_RGBA8)
    bat.blit_rect(cel,Rect2i(CUT,88,58,14),Vector2i(CUT,88))
    # Continue the wood grain behind the sleeve to cover the rotation pivot.
    bat.blit_rect(cel,Rect2i(148,88,12,11),Vector2i(CUT-12,88))
    cel.fill_rect(Rect2i(CUT,88,58,14),Color.TRANSPARENT)
    for y in range(88,93):
        for x in range(144 if y<91 else 145,CUT):
            if cel.get_pixel(x,y).r>.35:
                cel.set_pixel(x,y,Color.TRANSPARENT)
    var handle:=Image.create(256,256,false,Image.FORMAT_RGBA8)
    var cap:=Rect2i(75,85,11,13)
    handle.blit_rect(cel,cap,cap.position)
    handle.blit_rect(cel,Rect2i(86,87,7,10),Vector2i(86,87))
    cel.fill_rect(cap,Color.TRANSPARENT)
    knob=ImageTexture.create_from_image(handle)
    jersey = ImageTexture.create_from_image(cel)
    wood = ImageTexture.create_from_image(bat)

# Phase -1 starts the turn, 0 is maximum reach, 1 joins the follow-through.
# Never use the ball's location, the result or the catcher's position here.
static func projection(phase:float) -> Transform2D:
    var turn := clampf(phase,-1,1)
    var angle := -turn*(1.2 if turn<0 else .25)
    var reach := cos(turn*(1.10 if turn<0 else 1.02))
    return Transform2D(angle,Vector2(reach,1),0,AXIS)

func draw(canvas:Node2D,origin:Vector2,anchor:Vector2,scale_factor:float,phase:float):
    var camera := Transform2D(0,Vector2.ONE*scale_factor,0,origin-anchor*scale_factor)
    canvas.draw_set_transform_matrix(camera*projection(phase))
    canvas.draw_texture(wood,-AXIS,canvas.attack_ink)
    # Pivot the short exposed butt with the wrists, opposite the barrel.
    var pivot:=Vector2(90,92)
    canvas.draw_set_transform_matrix(camera*Transform2D(-.27*phase,pivot+Vector2(-3*phase,1)))
    canvas.draw_texture(knob,-pivot,canvas.attack_ink)
    canvas.draw_set_transform_matrix(camera)
    canvas.draw_texture(jersey,Vector2.ZERO,canvas.attack_ink)
    canvas.draw_set_transform(Vector2.ZERO)
