extends Node2D
# Each block has a leader's beat. The rows behind respond a fraction later.
const ROWS := 6
const TILE := 24
const STYLES := 32
var faces:Texture2D
var spectators:Array[Vector4] = []
var clock := 0.0
var last_tick := -1
var reaction_time := -1.0
var on_attack := false
var energy := 0.0
var exit_speed := 0
var idle_text := "BULLPEN"
var pitch_speed := 0
var in_flight := false
var left := 0.0
var right := 0.0

func _ready():
    z_index=-1
    texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
    var rng := RandomNumberGenerator.new()
    rng.seed=284
    # Cache six gestures per outfit. This texture is only for the distant stands.
    var pixels := Image.create(TILE*STYLES,TILE*6,false,Image.FORMAT_RGBA8)
    for n in STYLES:
        var kit := Color(["d94134","ff744e","fdf1db","a22e29","f34938","ede9df","414c6a","dc3543","edf0fa","df5142","eaa451","6d2834","e44347","fff1d0","d34237","173049",
                          "217ccc","52bde2","fff3de","203d92","2484df","d9e8f0","192e51","4765cd","e9eae9","5497eb","ffcb5b","202e57","63acd9","fff8d1","2262bb","294a9b"][n])
        var skin := Color(["c77f5b","e9ab79","ffcf9e","975645","e8a07b"][n%5])
        var cap := Color("f95b4c" if n<16 else "4499fc") if n%3 else Color("202437")
        var stick := Color("ffb552" if n<16 else "a0ecff")
        for k in 6:
            var o := Vector2i(n*TILE+12,k*TILE+15)
            var shadow := kit.darkened(.51)
            pixels.fill_rect(Rect2i(o+Vector2i(-5,1),Vector2i(10,7)),shadow)
            pixels.fill_rect(Rect2i(o+Vector2i(-4,0),Vector2i(8,6)),kit)
            pixels.fill_rect(Rect2i(o+Vector2i(-3,-5),Vector2i(6,6)),Color("281d29"))
            pixels.fill_rect(Rect2i(o+Vector2i(-2,-4),Vector2i(4,5)),skin)
            pixels.fill_rect(Rect2i(o+Vector2i(-3,-6),Vector2i(6,2)),cap)
            pixels.fill_rect(Rect2i(o+Vector2i(-3,-4),Vector2i(7,1)),cap.darkened(.3))
            pixels.fill_rect(Rect2i(o+Vector2i(-2,1),Vector2i(4,1)),shadow)
            if n%3: pixels.set_pixelv(o+Vector2i(2,3),Color("ffefce"))
            for side:int in [-1,1]:
                var hand := Vector2i([5,3,1,6,7,5][k]*side,[5,1,1,-3,-6,-8][k])
                var shoulder := Vector2i(4*side,2)
                for t in 12:
                    var p := Vector2(shoulder).lerp(Vector2(hand),t/11.0)
                    pixels.fill_rect(Rect2i(o+Vector2i(p),Vector2i(2,2)),kit if t<6 else skin)
                if k>=3 and n%3==0:
                    for h in 6:
                        pixels.fill_rect(Rect2i(o+hand+Vector2i(side*int(h*.45),-h),Vector2i(2,1)),stick)
                if k==5 and n%5==1:
                    pixels.fill_rect(Rect2i(o+Vector2i(-6,-11),Vector2i(13,4)),cap)
                    pixels.fill_rect(Rect2i(o+Vector2i(-5,-10),Vector2i(11,1)),Color.WHITE)
    faces=ImageTexture.create_from_image(pixels)
    for j in ROWS:
        var dx := 9.0+j*.74
        for i in ceili(1280/dx):
            var x := i*dx+dx*(j%2)*.5+rng.randf_range(-1.3,1.3)
            var clear := x>507 and x<773
            for aisle:int in [68,216,368,500,780,912,1064,1212]:
                if absf(x-aisle-signi(aisle-640)*(2*j-5))<10: clear=true
            if clear or rng.randf()<.044: continue
            var style := rng.randi_range(0,15)+(16 if x>640 else 0)
            spectators.append(Vector4(x,j,style,rng.randf()))

func reset_pitch(speed:int):
    pitch_speed=speed
    in_flight=false
    reaction_time=-1
    exit_speed=0
    energy=0
    left=response(false,clock)
    right=response(true,clock)
    queue_redraw()

func react(hit:bool, strength:float, speed:int):
    reaction_time=clock
    on_attack=hit
    energy=strength
    exit_speed=speed if hit else 0
    queue_redraw()

func advance(dt:float, released:bool):
    clock+=dt
    in_flight=released
    var tick := int(clock*18)
    if tick==last_tick:return
    last_tick=tick
    left=response(false,clock)
    right=response(true,clock)
    queue_redraw()

func response(blue:bool,at:float)->float:
    var base := .56 if blue else .11
    if reaction_time<0:return base
    var age := at-reaction_time
    var pulse := smoothstep(.095,.34,age)*(1.0-smoothstep(.68,1.65,age))
    var target := (.58+.42*energy if on_attack else .37+.43*energy) if blue==on_attack else .06
    return lerpf(base,target,pulse)

func flag(p:Vector2,blue:bool,phase:float,level:float):
    var v := Vector2(sin(phase)*8,-18-level*10)
    var side := 1 if blue else -1
    var a := p+v
    draw_line(p,a,Color("ddc796"),2)
    var team := Color("256ccc" if blue else "d62c3f")
    for i in 13:
        var dy := sin(phase*2.0+i*.38)*i*.15+i*.17
        var x := a.x+side*2*i
        var y := a.y+dy
        draw_rect(Rect2(x,y,2.3,14),team.lightened(.12*sin(i*.75)+.12))
        draw_rect(Rect2(x,y+6,2.3,3),Color("ffeecf"))

func _draw():
    for fan in spectators:
        var blue := fan.x>640
        var level := response(blue,clock-.00022*absf(fan.x-640)-fan.w*.12)
        var beat := sin(clock*8.7+floor(fan.x/150)*.65+fan.w*1.6-fan.y*.22)
        var gesture := 0
        if fan.w<level:
            gesture=(4 if beat>0 else 3) if level>.72 or fan.w<level*.51 else (2 if beat>0 else 1)
            if level>.73 and beat>.25:gesture=5
        elif beat>.76 and fan.w>.84:gesture=1
        var sz := .65+.067*fan.y
        var lift := (level*3.0+maxf(0,beat)*2 if gesture>=3 else 0.0)
        var pos := Vector2(fan.x,66+fan.y*10+fan.w*3-lift)
        var shade := .62+fan.y*.07
        draw_texture_rect_region(faces,Rect2((pos-Vector2(12,15)*sz).round(),Vector2.ONE*roundf(TILE*sz)),Rect2(fan.z*TILE,gesture*TILE,TILE,TILE),Color(shade,shade,shade))
    for x:int in [110,323,464,815,954,1154]:
        var level := right if x>640 else left
        flag(Vector2(x,102+(x%4)*4),x>640,clock*(2.9 if x>640 else 2.2)+x,level)
    draw_rect(Rect2(0,120,517,4),Color("f1b737"))
    draw_rect(Rect2(763,120,517,4),Color("f1b737"))
    var title := "EXIT VELOCITY" if exit_speed>0 else ("PITCH SPEED" if in_flight else "DIAMOND  RUSH")
    var reading := ("%d  km/h" % (exit_speed if exit_speed>0 else pitch_speed)) if in_flight else idle_text
    draw_string(ThemeDB.fallback_font,Vector2(546,72),title,HORIZONTAL_ALIGNMENT_CENTER,188,16,Color("9beae4"))
    draw_string(ThemeDB.fallback_font,Vector2(546,112 if idle_text!="BULLPEN" else 97),reading,HORIZONTAL_ALIGNMENT_CENTER,188,22,Color("ffcf5a"))
