extends RefCounted
# Rig the original first PixelLab contact cel. The hand grid uses exactly
# the same UVs and finger weights as the strike, with no cut at the cuffs.
const GRIP:=Vector2(138,91)
const PALMS=Rect2i(120,77,36,28)
const TIP=Vector2(48,44)
var body:Texture2D
var bat:Texture2D
var rest:=PackedVector2Array()
var uv:=PackedVector2Array()
var pts:=PackedVector2Array()
var ink:=PackedColorArray()
var indices:=PackedInt32Array()
var cloth_indices:=PackedInt32Array()
var palm_indices:=PackedInt32Array()
var hips:Vector2
var knees:float
var chest:Vector2
var wrist:Transform2D
var head:Vector2
var bend:float
var weight:float

func _init(sheet:Image):
    var cel:=sheet.get_region(Rect2i(0,0,256,256))
    var wood:=Image.create(256,256,false,Image.FORMAT_RGBA8)
    # Follow both edges of the taper to the taped grip. The overlap is
    # behind the barrel, sampled from the adjoining helmet and collar.
    for x in range(42,119):
        var top:=30 if x<97 else floori(0.56*x+9.4)
        var bottom:=74 if x<97 else ceili(.49*x+25.8)
        var strip:=Rect2i(x,top,1,bottom-top+1)
        wood.blit_rect(cel,strip,strip.position)
        cel.fill_rect(strip,Color.TRANSPARENT)
        if x>=99:
            for y in range(top,bottom+1):
                var edge:=cel.get_pixel(x,top-1 if y<bottom-1 else bottom+1)
                if edge.a>.5:cel.set_pixel(x,y,edge.darkened(.4))
    body=ImageTexture.create_from_image(cel)
    bat=ImageTexture.create_from_image(wood)
    var xs:=range(84,120,4)+range(120,157)+[160,164,168]
    var ys:=range(29,77,4)+range(77,106)+range(109,206,4)
    var stride:=xs.size()
    for y in ys:
        for x in xs:
            var k:=rest.size()
            rest.append(Vector2(x,y))
            uv.append(Vector2(x,y)/256.0)
            ink.append(Color.YELLOW)
            if x>=PALMS.position.x and x<=PALMS.end.x and y>=PALMS.position.y and y<=PALMS.end.y:palm_indices.append(k)
            else:cloth_indices.append(k)
            if x>xs[0] and y>ys[0]:
                indices.append_array(PackedInt32Array([k-stride-1,k-stride,k,k-stride-1,k,k-1]))
    pts=rest.duplicate()

# Timing comes from the batter's identity, not the frame rate or pitch RNG.
func pose(player:Dictionary,age:float,t:float):
    var identity:=float(player.no)*.61803399+float(player.contact)*1.73
    var style:=fposmod(identity,1.0)
    var lift:=clampf((float(player.power)-.8)/.4,0,1)
    var quick:=clampf((float(player.speed)-.8)/.4,0,1)
    var period:=1.32+.64*style-.19*quick
    var phase:=TAU*(age/period+style)
    # One weight transfer per cycle. Wrists settle after the hips.
    var set:=.5-.5*cos(phase)
    var gather:=.5-.5*cos(phase-.54)
    var cock:=.5-.5*cos(phase-.92)
    weight=smoothstep(0.0,.24,age)*(1.0-smoothstep(-.86,-.46,t))
    hips=Vector2((quick-.5)*4.0-3.5*set,1.7*quick+2.7*set)*weight
    knees=(1.8*quick+2.8*set)*weight
    chest=hips+Vector2(2.6*(.5-lift)-1.7*gather,1.8*lift+gather)*weight
    head=chest*Vector2(.68,.82)
    bend=(.045*(style-.5)-.041*gather)*weight
    var turn:=(-.084+.132*lift+.185*(cock-.38))*weight
    var offset:=chest+Vector2(-2.6*cock,2.2*(1-lift)-3.1*cock)*weight
    wrist=Transform2D(turn,GRIP+offset-GRIP.rotated(turn))

func joint(p:Vector2)->Vector2:
    if p.y>=178:return p
    if p.y>=126:
        # Fold the bent knees outward while both cleats remain planted.
        var upper:=smoothstep(126,155,p.y)
        var shin:=1.0-smoothstep(155,178,p.y)
        return p+hips*(1.0-upper)+Vector2(knees*upper*shin,hips.y*.43*upper*shin)
    var torso:=p+chest.lerp(hips,smoothstep(100,126,p.y))
    var eye:=p+head+((p-Vector2(121,74)).rotated(bend)-(p-Vector2(121,74)))
    var shoulder:=eye.lerp(torso,smoothstep(69,84,p.y))
    var grip:=smoothstep(99,119,p.x)*smoothstep(69,82,p.y)*(1.0-smoothstep(104,120,p.y))
    return shoulder.lerp(wrist*p,grip)

func deform(hands):
    for k in cloth_indices:pts[k]=joint(rest[k])
    for j in palm_indices.size():
        var k:=palm_indices[j]
        pts[k]=joint(hands.pos[j])
        ink[k]=hands.color[j]

func draw(c,origin:Vector2,anchor:Vector2,zoom:float):
    var hands=c.fingers
    if hands.cloth!=body:hands.bind(0,body,Vector2.ZERO)
    hands.active=true
    hands.update(c.attack_ink)
    deform(hands)
    var camera:=Transform2D(0,Vector2.ONE*zoom,0,origin-anchor*zoom)
    c.draw_set_transform_matrix(camera)
    RenderingServer.canvas_item_add_triangle_array(c.get_canvas_item(),indices,pts,ink,uv,
        PackedInt32Array(),PackedFloat32Array(),body.get_rid())
    c.draw_set_transform_matrix(camera*wrist)
    c.draw_texture(bat,Vector2.ZERO,c.attack_ink)
    c.draw_set_transform(Vector2.ZERO)
