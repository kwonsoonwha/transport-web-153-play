extends RefCounted

# The first nine players of each original diamond/game.js lineup. Columns:
# jersey, broadcast name, original name, contact, power, speed, glove, arm.
const CLUBS := [
    ["Busan", "BOLTS", "63ccff", "Speed + glove", [
        [7,"B. Han","한바람",89,54,99,93,80],
        [34,"J. Ryu","류지환",98,61,86,98,86],
        [21,"T. Yoon","윤태준",90,86,77,84,96],
        [55,"T. Kang","강태산",65,99,42,72,66],
        [12,"J. Oh","오재혁",76,91,58,79,89],
        [9,"E. Park","박이든",83,73,82,74,74],
        [47,"D. Choi","최도윤",68,71,49,91,98],
        [16,"H. Jung","정한결",78,46,91,96,78],
        [3,"K. Baek","백강호",42,38,53,70,95]]],
    ["Seoul", "FOXES", "ff786a", "Power + arm", [
        [11,"J. Seo","서준호",86,64,95,95,93],
        [4,"C. Lim","임찬우",95,51,89,91,76],
        [27,"H. Jang","장현우",86,92,67,82,87],
        [44,"D. Ko","고대웅",71,97,48,62,85],
        [25,"G. Min","민건우",80,85,57,86,71],
        [8,"S. Nam","남시후",74,79,81,81,99],
        [23,"S. Cho","조승재",81,55,97,97,89],
        [2,"I. Hwang","황인호",65,68,54,96,88],
        [17,"D. Lee","이도경",49,43,56,78,90]]],
    ["Daegu", "LIGHTS", "ffc14f", "Power bats", [
        [27,"J. Yoo","유재성",81,64,92,88,82],
        [44,"J. Choi","최정우",89,71,77,91,79],
        [61,"H. Jang","장한결",84,94,63,76,94],
        [78,"W. Kang","강우진",75,100,43,67,74],
        [6,"D. Seo","서동혁",79,95,56,71,89],
        [23,"H. Lee","이현찬",75,89,61,73,81],
        [40,"S. Oh","오세준",74,58,72,87,78],
        [57,"W. Jung","정우빈",65,81,45,85,93],
        [74,"H. Noh","노현수",42,44,54,78,98]]],
    ["Incheon", "WAVE", "51ebbf", "Fast runners", [
        [40,"E. Cha","차은호",91,49,100,98,96],
        [57,"S. An","안시완",87,50,97,96,91],
        [74,"T. Moon","문태경",84,83,93,94,99],
        [2,"J. Shin","신정훈",73,94,64,80,75],
        [19,"J. Yang","양재현",77,74,79,81,81],
        [36,"Y. Jung","정유빈",79,58,99,98,97],
        [53,"J. Lee","이정빈",83,51,91,92,82],
        [70,"H. Bae","배하준",62,59,65,92,95],
        [87,"K. Choi","최기준",43,44,54,78,94]]],
    ["Gwangju", "COMETS", "d69bff", "Contact bats", [
        [53,"W. Choi","최우현",93,60,91,92,82],
        [70,"Y. Kim","김예준",99,52,81,90,84],
        [87,"M. Seo","서민규",96,76,75,80,89],
        [15,"T. Yoo","유태오",85,92,50,77,72],
        [32,"S. Han","한서율",92,81,62,80,88],
        [49,"J. Cho","조준서",89,72,78,83,80],
        [66,"S. Baek","백시온",88,58,78,95,79],
        [83,"S. Lee","이상운",77,56,49,91,96],
        [11,"D. Joo","주동현",44,44,54,78,91]]],
    ["Daejeon", "FALCONS", "ff98c7", "Strong defense", [
        [66,"S. Yoon","윤시후",84,53,95,94,86],
        [83,"D. Lee","이동규",88,46,84,97,89],
        [11,"H. Shin","신한울",84,77,76,90,94],
        [28,"J. Choi","최진수",75,93,58,80,71],
        [45,"H. Seo","서효준",74,82,68,91,88],
        [62,"D. Kim","김도건",80,69,82,89,87],
        [79,"E. Baek","백은찬",77,49,83,95,85],
        [7,"J. Lim","임주원",70,59,55,99,100],
        [24,"T. Oh","오태건",45,44,54,78,89]]]
]

var teams:Array = []

func _init():
    for club in CLUBS:
        var lineup:Array = []
        var defense := 0.0
        for row in club[4]:
            lineup.append({"no": row[0], "name": row[1], "original": row[2],
                "contact": rating(row[3]), "power": rating(row[4]), "speed": rating(row[5]),
                "glove": row[6], "arm": row[7]})
            defense += row[6]*0.65 + row[7]*0.35
        teams.append({"name":club[0]+" "+club[1], "city":club[0], "code":club[1],
            "color":Color(club[2]), "style":club[3], "roster":lineup,
            "field":clampf(1.0+(defense/9.0-85.0)*0.015,0.8,1.2)})

func rating(raw:int)->float:
    return clampf(1.0+(raw-70.0)/150.0,0.8,1.2)

const INK := Color("081628")
const CARD := Color("122943")
const LIGHT := Color("f8f9ec")
const MUTED := Color("b6cdde")
const GOLD := Color("ffd462")
const EDGE := Color("34546e")
const GREEN := Color("68e6bc")

func box(c,x,y,w,h,col):
    c.draw_rect(Rect2(x,y,w,h),col)

func centered(c,x,y,w,txt,size,col):
    var font := ThemeDB.fallback_font
    var width := font.get_string_size(txt,HORIZONTAL_ALIGNMENT_LEFT,-1,size).x
    var actual := mini(size,floori(size*w/maxf(1.0,width)))
    c.draw_string(font,Vector2(x,y),txt,HORIZONTAL_ALIGNMENT_CENTER,w,actual,col)

func menu(c,m):
    box(c,0,0,1280,720,Color("041326a8"))
    box(c,0,0,1280,6,GOLD)
    box(c,0,113,1280,509,Color("051729ee"))
    c.draw_ball(Vector2(90,59),29)
    c.label(138,79,"DIAMOND RUSH",55,LIGHT)
    centered(c,866,70,353,"GAME DAY    /    VS CPU",26,GOLD)
    c.label(60,167,"CHOOSE YOUR TEAM",27,LIGHT)
    c.label(987,166,"LEFT / RIGHT  or  tap",22,MUTED)
    for i in teams.size():
        var x := 60+196*i
        var t:Dictionary = teams[i]
        var col:Color = t.color
        var selected:bool = i==m.away
        box(c,x,192,180,130,col if selected else CARD)
        box(c,x,192,180,6,col)
        centered(c,x,230,180,t.city.to_upper(),18,INK if selected else MUTED)
        centered(c,x,267,180,t.code,29,INK if selected else col)
        centered(c,x,302,180,t.style,19,INK if selected else LIGHT)
        if selected:
            c.draw_colored_polygon(PackedVector2Array([Vector2(x+75,322),Vector2(x+105,322),Vector2(x+90,334)]),col)
    var away:Dictionary = teams[m.away]
    var home:Dictionary = teams[m.home]
    centered(c,60,366,495,"YOU   /   BAT FIRST",18,MUTED)
    centered(c,60,406,495,away.name.to_upper(),35,away.color)
    centered(c,555,396,170,"VS",30,LIGHT)
    centered(c,725,366,495,"CPU   /   HOME     C  or  tap to change",18,MUTED)
    centered(c,725,406,495,home.name.to_upper(),35,home.color)
    box(c,60,436,1160,2,EDGE)
    c.label(60,481,"INNINGS      UP / DOWN",21,MUTED)
    c.label(450,481,"ENTER    /    SPACE",21,MUTED)
    c.label(1010,481,"T   PRACTICE",18,MUTED)
    for i in 3:
        var n:int = [1,3,9][i]
        box(c,60+116*i,500,106,72,LIGHT if m.length==n else CARD)
        centered(c,60+116*i,548,106,str(n),33,INK if m.length==n else MUTED)
    box(c,994,500,226,72,CARD)
    centered(c,994,545,226,"10-PITCH CUP",19,MUTED)
    box(c,450,500,522,72,GOLD)
    centered(c,450,547,522,"PLAY   %d   INNING%s    >" % [m.length,"S" if m.length>1 else ""],29,INK)
    box(c,0,653,1280,67,Color("07182aec"))
    centered(c,16,695,1248,"BAT FIRST     /     THE PITCHER STARTS AUTOMATICALLY     /     SPACE OR TAP TO SWING",21,LIGHT)

func hud(c,m):
    var a:Dictionary = teams[m.away]
    var h:Dictionary = teams[m.home]
    box(c,0,0,1280,86,Color("071627f8"))
    box(c,0,86,1280,4,a.color if m.side==0 else h.color)
    for i in 2:
        var t:Dictionary = a if i==0 else h
        var y:=i*43
        if m.side==i:
            box(c,0,y,234,43,CARD)
            box(c,0,y,7,43,t.color)
        c.label(20,y+30,t.code,24,t.color)
        centered(c,161,y+31,66,str(m.scores[i]),28,LIGHT)
    box(c,234,0,125,86,CARD)
    centered(c,236,30,121,"TOP" if m.side==0 else "BOT",18,MUTED)
    centered(c,236,67,121,"%d / %d" % [m.inning,m.length] if m.inning<=m.length else "EX %d" % m.inning,27,LIGHT)
    for i in 3:
        var n:int=[m.balls,m.strikes,m.outs][i]
        var color:Color=[GREEN,GOLD,Color("ff7565")][i]
        c.label(385,23+i*27,["B","S","O"][i],19,LIGHT)
        for k in [3,2,3][i]:
            c.draw_circle(Vector2(425+k*25,16+i*27),8,color if k<n else EDGE)
    for i in 3:
        var base:Vector2=[Vector2(594,53),Vector2(568,27),Vector2(542,53)][i]
        c.draw_set_transform(base,PI*.25)
        box(c,-12,-12,24,24,GOLD if m.bases[i]!=null else EDGE)
        c.draw_set_transform(Vector2.ZERO)
    box(c,635,15,2,57,EDGE)
    c.label(663,31,"YOU BAT" if m.side==0 else "YOU PITCH",18,GREEN)
    if m.batter:
        c.label(663,66,"#%02d  %s" % [m.batter.get("no",0),m.batter.name],25,LIGHT)
    box(c,876,15,2,57,EDGE)
    centered(c,890,32,374,m.pitch_type,20,MUTED)
    centered(c,890,68,374,m.message,25,GOLD)
    box(c,0,665,1280,55,Color("071627f8"))
    centered(c,25,702,1230,m.controls,23,LIGHT)
    if m.phase in ["result","change"] and not m.message.is_empty():
        box(c,358,149,564,75,Color("051528ef"))
        box(c,358,149,6,75,GOLD)
        centered(c,377,198,526,m.message,33,LIGHT)

func final(c,m):
    var won:bool=m.scores[0]>m.scores[1]
    var accent:Color=GOLD if won else MUTED
    box(c,0,0,1280,720,Color("020f21b8"))
    box(c,200,76,880,568,INK)
    box(c,200,76,880,7,accent)
    centered(c,200,141,880,"DIAMOND RUSH    /    FINAL    /    INNING  %d" % m.inning,22,MUTED)
    centered(c,200,222,880,"VICTORY" if won else "DEFEAT",62,accent)
    c.label(272,280,"CLUB",19,MUTED)
    centered(c,732,280,130,"RUNS",19,MUTED)
    centered(c,868,280,130,"HITS",19,MUTED)
    for i in 2:
        var t:Dictionary=teams[m.away if i==0 else m.home]
        var y:=298+i*95
        box(c,260,y,760,86,CARD)
        box(c,260,y,6,86,t.color)
        c.label(290,y+55,t.name.to_upper(),30,t.color)
        centered(c,600,y+53,100,"YOU" if i==0 else "CPU",20,MUTED)
        centered(c,732,y+58,130,str(m.scores[i]),41,GOLD if m.scores[i]>m.scores[1-i] else LIGHT)
        centered(c,868,y+55,130,str(m.hits[i]),30,LIGHT)
    box(c,330,534,620,68,GOLD)
    centered(c,330,578,620,"ENTER   /   TAP FOR TEAM SELECT",24,INK)


func lines(c,m):
    var start:=maxi(0,m.inning-9)
    var count:=mini(9,maxi(m.length,m.inning))
    box(c,180,267,920,195,INK)
    box(c,180,267,920,5,GOLD)
    c.label(210,313,"INNING",20,MUTED)
    for i in count:
        centered(c,372+57*i,313,56,str(start+i+1),20,GOLD if start+i+1==m.inning else MUTED)
    centered(c,920,313,70,"R",21,GOLD)
    centered(c,991,313,70,"H",21,MUTED)
    for k in 2:
        var team:Dictionary=teams[m.away if k==0 else m.home]
        var y:=323+k*60
        box(c,188,y,900,57,CARD if k==m.side else INK)
        c.label(210,y+38,team.code,25,team.color)
        for i in count:
            var has_score:bool=start+i<m.line[k].size()
            var live:bool=k==m.side and start+i==m.inning-1
            var shown:String=str(m.line[k][start+i]) if has_score and not live else "-"
            centered(c,372+57*i,y+38,56,shown,24,MUTED if shown=="-" else LIGHT)
        centered(c,920,y+38,70,str(m.scores[k]),26,GOLD)
        centered(c,991,y+38,70,str(m.hits[k]),24,LIGHT)
    box(c,180,462,920,84,CARD)
    box(c,180,462,920,3,teams[m.away if m.side==0 else m.home].color)
    centered(c,120,516,1040,"UP NEXT     /     #%02d    %s" % [m.batter.no,m.batter.name],32,LIGHT)

# Same original PixelLab uniforms as the overhead view. Use the base
# landmarks of the cached home-plate camera and keep the release lane clear.
const FIELDER=preload("res://art/defense.webp")
const RUNNER=preload("res://art/run.png")
const GRASS=preload("res://field.gd")
const SET_POS=[Vector2(244,194),Vector2(703,178),Vector2(1036,194),Vector2(405,231),Vector2(875,231),Vector2(184,274),Vector2(1096,274)]
const BAGS=[Vector2(1133,305),Vector2(640,226),Vector2(147,305)]

func diamond(c,m):
    var load_up:float=smoothstep(-.43,-.05,c.time)*(1.0-smoothstep(.5,.9,c.time))
    for i in SET_POS.size():
        var pos:Vector2=SET_POS[i]
        var h:=42.0 if i<3 else 64.0 if i<5 else 82.0
        var frame:=1 if load_up<.42 else 2
        GRASS.patch(c,pos,Vector2(h*.27,h*.065),Color("08203776"))
        c.draw_texture_rect_region(FIELDER,Rect2(pos-Vector2(.5,.936)*h,Vector2.ONE*h),Rect2(frame*144,0,144,144))
    for i in 3:
        if m.in_play_bases[i]==null:continue
        var pos:Vector2=BAGS[i]
        var delta:Vector2=[Vector2(-35,-8),Vector2(-58,7),Vector2(34,12)][i]
        pos+=delta*(1.0 if i==1 else load_up)
        var h:=85.0 if i==1 else 112.0
        var frame:=2+int(load_up*5) if i!=1 and load_up>.01 and load_up<.99 else 0
        GRASS.patch(c,pos,Vector2(h*.21,h*.05),Color("07162966"))
        c.draw_set_transform(pos,0,Vector2(1 if i==2 else -1,1))
        c.draw_texture_rect_region(RUNNER,Rect2(-h*.5,-h*.76,h,h),Rect2(frame*256,0,256,256),c.attack_ink)
        c.draw_set_transform(Vector2.ZERO)
