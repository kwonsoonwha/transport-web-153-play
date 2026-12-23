extends Node2D

const Ground = preload("res://field.gd")

func box(x:int,y:int,w:int,h:int,tone:String):
    draw_rect(Rect2(x,y,w,h),Color(tone))

func signboard(x:int,w:int,background:String,ink:String,caption:String):
    box(x,130,w,23,background)
    draw_string(ThemeDB.fallback_font,Vector2(x,147),caption,HORIZONTAL_ALIGNMENT_CENTER,w,15,Color(ink))
    for k in range(131,153,3):
        box(x,k,w,1,"11253426")

func _draw():
    # One-shot backdrop. Leave the centre-field sightline dark behind the ball.
    box(0,0,1280,162,"101e31")
    for x in range(0,1280,42):
        box(x+1,44,40,14,"1f3a50")
        box(x+3,47,36,7,"44667a" if (x/42)%3 else "9d7053")
        for i in 4:
            box(x+i*9+3,46,2,9,"142138")
    for x in range(0,1280,9):
        box(x,55,7,2,"ffdfa3" if x%5 else "819aac")
    box(0,58,1280,4,"060e1e")
    for j in 6:
        box(0,63+j*10,1280,4,"293c53")
        box(0,67+j*10,1280,6,"122137")
    for x in [68,216,368,500,780,912,1064,1212]:
        for j in 12:
            var u:int = x+(j-6)*signi(x-640)
            box(u-8,62+j*5,16,3,"576679")
            box(u-8,65+j*5,16,2,"29394d")
            if j%3==0:box(u-6,62+j*5,3,2,"ffda94")
        draw_line(Vector2(x-6*signi(x-640),62),Vector2(x+6*signi(x-640),122),Color("b7cbd2"),1.4)
    box(514,45,252,80,"0b1622")
    box(522,49,236,60,"243849")
    box(525,52,230,53,"061621")
    for y in range(53,105,3):
        box(525,y,230,1,"112e3b")
    box(529,56,4,45,"f9ac45")
    box(747,56,4,45,"f9ac45")
    for k in range(3):
        box(538,60+k*15,4,6,"559bbd")
        box(738,60+k*15,4,6,"559bbd")
    box(0,119,1280,39,"0d3541")
    for x in range(0,1280,32):
        box(x,121,30,35,"115052")
        box(x,124,30,2,"267068")
        box(x+29,126,1,30,"103f47")
    box(0,120,1280,4,"f1b737")
    box(0,124,1280,1,"835232")
    box(0,155,1280,4,"0a3332")
    for side in [-1,1]:
        signboard(4 if side<0 else 1116,160,"10365b","edfbff","D I A M O N D")
        signboard(169 if side<0 else 955,156,"b73c32","fff7db","RUSH  •  PARK")
        signboard(330 if side<0 else 801,149,"ebddbc","14423f","BASEBALL")
        for px in [351,458] if side<0 else [822,929]:
            for row in range(-5,6):
                box(px-5+absi(row),141+row,11-2*absi(row),1,"14423f")
    box(517,110,246,47,"0e3439")
    box(517,110,246,4,"112a34")
    for x in range(521,762,15):
        box(x,116,2,39,"12393b")
    Ground.paint(self)
