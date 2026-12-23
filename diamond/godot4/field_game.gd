extends RefCounted
# All coordinates are metres. Origin at home, +y toward centre field.
const Flight=preload("res://flight.gd")
const Ground=preload("res://field.gd")
const FIELD=preload("res://art/defense.webp")
const RUN=preload("res://art/run.png")
const SLIDE=preload("res://art/slide.webp")
const BAG=[Vector2.ZERO,Vector2(19.397,19.397),Vector2(0,38.794),Vector2(-19.397,19.397),Vector2.ZERO]
const START=[Vector2(0,17),Vector2(18,24),Vector2(9,34),Vector2(-19,25),Vector2(-9,34),Vector2(-38,59),Vector2(0,77),Vector2(38,59),Vector2(0,-2)]
const TAG=["P","1B","2B","3B","SS","LF","CF","RF","C"]
# In field coordinates the foul lines are x = +/-y. Manual and automatic
# defense use the same playable apron outside those lines.
const FOUL_LIMIT:=8.0
const BASE_DISTANCE:=27.432
const GOLD=Color("ffcf61")
var done:=false
var runs:=0
var winning_run:=0
var walkoff:=false
var outs:=0
var bases:Array=[]
var result:=""
var foul:=false
var is_hit:=false
var prior:=0
var manual:=false
var selected:=0
var steer:=Vector2.ZERO
var run_order:=0
var backup:=-1
var clock:=0.0
var exit_clock:=0.0
var skill:=1.0
var ball:=Flight.new()
var landed:=false
var homer:=false
var depth:=0.0
var deep_read:=false
var pos:=Vector2.ZERO
var height:=0.0
var players:=START.duplicate()
var moving:=[]
var last_move:=[]
var race:=[]
var handler:=-1
var pickup:=Vector2.ZERO
var owner:=-1
var receiving:=[8,1,2,3,8]
var held:=0.0
var towards:=0
var thrown:=false
var launch:=Vector2.ZERO
var flight_time:=0.0
var elapsed:=0.0
var trail:Array[Vector3]=[]
var ground_out:=false
var was_fly:=false
var tag_started:=-1.0
# A fly-ball tag-up and a defender applying a tag are separate events.
var tag_bag:=0
var tag_owner:=-1
var secure_time:=-1.0
var tag_contact:=false
var incoming_tag:=false
const REACH:=.55
const CONTACT_RADIUS:=.17
const SWEEP_SECONDS:=.185
var fair_past_bag:=false
var home_time:=0.0

func start(hit, runners:Array, prior_outs:int, batter:Dictionary, defense:Dictionary, human_fielding:bool):
    prior=prior_outs
    skill=clampf(defense.get("field",1.0),.8,1.2)
    manual=human_fielding
    bases=runners.duplicate()
    for i in 9:
        moving.append(Vector2.ZERO)
        last_move.append(0.0)
    for i in range(3,-1,-1):
        var player=batter if i==0 else runners[i-1]
        if player!=null:
            race.append({"who":player,"origin":i,"progress":float(i),"goal":i+1 if i==0 or prior==2 else i,
                "pace":clampf(player.get("speed",1.0),.8,1.2)*7.05/27.432,"out":false,"scored":false,"arrived":-1.0})
    ball.pos=hit.pos
    ball.velocity=hit.velocity
    ball.top=hit.top
    ball.side=hit.side
    pos=xy(ball)
    height=ball.pos.z
    _plan()

func choose(base:int):
    if manual and not thrown and not done and not homer:selected=clampi(base,0,4)

# The offense can commit before the bounce, but runners still wait on a fly.
func command_run(push:bool):
    if manual or done or homer or foul:return
    run_order=1 if push else -1
    if landed or was_fly:_order_bases()

func _order_bases():
    # Plan from the trailing runner forward. With two runners between the
    # same bags, stopping the leader cannot strand the trailer on that bag.
    var free:=1
    for i in range(race.size()-1,-1,-1):
        var r:Dictionary=race[i]
        if r.out or r.scored:continue
        var base:=maxi(free,ceili(r.progress))
        if _force(r):base=maxi(base,r.origin+1)
        if run_order>0:base=maxi(base,r.goal+1)
        r.goal=mini(4,base)
        if r.progress<r.goal:r.arrived=-1.0
        free=r.goal+1

func xy(obj)->Vector2:
    return Vector2(obj.pos.x,obj.pos.y)

func wall(p:Vector2)->float:
    return 120.0-40.0*pow(p.normalized().x,2)

# Compare intercept times on a projected trajectory. Predictions never award outs.
func _plan():
    var f:=Flight.new()
    f.pos=ball.pos
    f.velocity=ball.velocity
    f.top=ball.top
    f.side=ball.side
    for j in range(1,401):
        _advance(f,.025)
        var p:=xy(f)
        var t:=j*.025
        if f.pos.z>2.12 or t<.2:continue
        var best:=INF
        for k in 9:
            var d:float=players[k].distance_to(p)
            var reach:=maxf(0,t-.26)*speed(k)+.74
            if d<=reach and d<best:
                handler=k
                pickup=p
                best=d
        if handler>=0:break
    if handler<0:
        handler=6
        pickup=xy(f)
    if handler==1:receiving[1]=0
    if handler==2 or (handler!=4 and pickup.x>0):receiving[2]=4
    if handler==3:
        receiving[3]=4
        receiving[2]=2
    if handler==8:receiving[4]=0

func speed(k:int)->float:
    return (6.65 if k in [5,6,7] else 6.15)*skill

func _advance(f,dt:float):
    f.advance(dt)
    if f.pos.z<.04:
        f.pos.z=.04
        if f.velocity.z<-.65:
            f.velocity*=Vector3(.80,.80,-.41)
        else:
            f.velocity.z=0
            f.velocity=f.velocity.move_toward(Vector3.ZERO,4.2*dt)
        f.top=0
        f.side=0
    var p:=xy(f)
    if p.length()>wall(p) and f.pos.z<3.0 and f.velocity.dot(Vector3(p.x,p.y,0))>0:
        f.velocity=f.velocity.bounce(Vector3(p.x,p.y,0).normalized())*.48

func _move(k:int,target:Vector2,dt:float):
    var v:Vector2=players[k].move_toward(target,speed(k)*dt)-players[k]
    players[k]+=v
    moving[k]=v
    last_move[k]+=v.length()

func _defend(dt:float):
    if clock<.26:return
    var directing:=manual and owner<0 and steer.length_squared()>.001
    # In case the player runs away from a loose ball, send an outfielder
    # to back up the play without pulling anybody off a covered bag.
    if directing and backup<0:
        var closest:=INF
        for f in [5,6,7]:
            if f==handler:continue
            var dist:float=players[f].distance_to(pickup)
            if dist<closest:
                closest=dist
                backup=f
    for k in 9:
        var aim:Vector2=players[k]
        if k==handler and directing:
            aim+=steer.limit_length(1.0)*speed(k)*dt
            aim.y=maxf(-3.0,aim.y)
            aim.x=clampf(aim.x,-aim.y-FOUL_LIMIT,aim.y+FOUL_LIMIT)
            aim=aim.limit_length(maxf(wall(aim),players[k].length()))
        elif k==handler and owner<0:
            aim=_chase_target(pos,ball.velocity)
        elif k==backup and owner<0 and (clock>2.2 or landed):
            aim=pos
        elif owner==k:
            if towards>0 and receiving[towards]==owner:aim=BAG[towards]
        else:
            for b in range(1,5):
                if receiving[b]==k:aim=BAG[b]
            if towards>0 and k==receiving[towards]:aim=BAG[towards]
            if k>=5 and k<=7 and owner<0:aim=START[k].lerp(pickup,.20)
        _move(k,aim,dt)

func _force(r:Dictionary)->bool:
    for j in r.origin:
        var active:=false
        for s in race:
            if s.origin==j and not s.out:active=true
        if not active:return false
    return true

func _chase_target(at:Vector2,v:Vector3)->Vector2:
    if pickup.distance_to(at)>2.0 and v.length()>1 and (pickup-at).dot(Vector2(v.x,v.y))>0:
        return pickup
    return at

# A grounder may already be past the first predicted catch point. Estimate
# the chase from the live positions, including the bounce off the wall.
# Sample once per decision for all runners, without moving the live ball.
func _read_chase()->Vector3:
    var f:=Flight.new()
    f.pos=ball.pos
    f.velocity=ball.velocity
    f.top=ball.top
    f.side=ball.side
    var defender:Vector2=players[handler]
    var at:=pos
    var dt:=1.0/60.0
    var elapsed_time:=0.0
    for i in 360:
        if f.pos.z<=2.12 and defender.distance_to(at)<=.75:break
        defender=defender.move_toward(_chase_target(at,f.velocity),speed(handler)*dt)
        _advance(f,dt)
        at=xy(f)
        elapsed_time+=dt
    return Vector3(at.x,at.y,elapsed_time)

# Only chooses the next base. Actual catches, throws and tags still go
# through _live, _relay and _touch. GO/HOLD take precedence.
func _can_stretch(r:Dictionary,bag:int,read:Vector3)->bool:
    var source:=Vector2(read.x,read.y)
    var gather:=read.z
    var cover:float=players[receiving[bag]].distance_to(BAG[bag])/speed(receiving[bag])
    var throw_eta:=maxf(gather+.39,cover)+_throw_seconds(source.distance_to(BAG[bag]))
    var run_eta:float=(bag-r.progress)/r.pace
    # The approaching runner can be tagged 72 cm before the bag.
    return run_eta+.10<throw_eta

func _commit():
    var stretch:=depth>112.0 and clock>6.0 and not homer and run_order==0
    if stretch:deep_read=true
    var read:=_read_chase() if depth>78.0 and not homer and run_order==0 else Vector3.ZERO
    var ahead:=5
    for r in race:
        var count:=1 if _force(r) or prior==2 or depth>38.0 else 0
        if depth>78.0 and r.origin<=2 and not homer:
            # A later read must not turn a runner back between bags.
            var next:int=r.origin+2
            if r.goal>=next or _can_stretch(r,next,read):count=2
        if stretch and count==2 and r.origin<=1 and _can_stretch(r,r.origin+3,read):count=3
        if homer:count=4
        r.goal=mini(mini(4,r.origin+count),ahead-1)
        if r.progress<r.goal:r.arrived=-1.0
        if r.goal!=4:ahead=r.goal

# Approximate loss of horizontal speed on long arcing throws. A single
# flight time drives both defensive estimates and the ball on screen.
func _throw_seconds(distance:float)->float:
    var travel:=distance/(36.0*skill)
    return travel*(1.0+maxf(0.0,distance-40.0)*.003)

# Occupied bases are held through the catch with fewer than two outs.
# ETA only informs the decision. The throw and runner must still finish live.
func _caught_fly():
    was_fly=true
    runs=0
    race[-1].out=true
    outs=1
    if prior==2:
        _finish()
        return
    var occupied:=5
    for r in race:
        if r.origin==0:continue
        var next:int=r.origin+1
        var throw_time:=.39+_throw_seconds(pos.distance_to(BAG[next]))
        var run_time:float=.21+1.0/r.pace
        # Be aggressive going home, conservative when advancing to a bag.
        var risk:=.48 if next==4 else .18
        if next<occupied and (run_order>0 or (run_order==0 and throw_time+risk>=run_time)):
            r.goal=next
            tag_started=clock
        occupied=r.goal
    if tag_started<0:_finish()

func _run(dt:float):
    var ahead:=5.0
    var stride:=clampf((clock-.07)*1.6,0,1)
    if tag_started>=0:stride=clampf((clock-tag_started-.06)/.30,0,1)
    for r in race:
        if r.out or r.scored:continue
        if r.progress<r.goal:
            var bound:=maxf(r.progress,minf(r.goal,ahead-.14))
            r.progress=minf(bound,r.progress+r.pace*dt*stride)
            if r.progress>=r.goal:
                r.arrived=clock
                if r.goal==4:
                    r.scored=true
                    runs+=1
        if not r.scored:ahead=r.progress

func _finish():
    selected=0
    done=true
    if foul:
        runs=0
        result="FOUL BALL"
        return
    bases=[null,null,null]
    if prior+outs<3:
        for r in race:
            if not r.out and not r.scored:bases[r.goal-1]=r.who
    if outs==3:result="TRIPLE PLAY"
    elif was_fly:
        if outs>1:result="SAC FLY + TAG OUT" if runs else "DOUBLE PLAY"
        elif runs:result="SAC FLY"
        elif tag_started>=0:result="FLY OUT + ADVANCE"
        else:result="FLY OUT"
    elif homer:
        result="HOME RUN"
        is_hit=true
    elif outs>=2:result="DOUBLE PLAY"
    elif race[-1].out and race[-1].progress>=1 and not ground_out:
        # Credit only bases the batter touched safely before an extra-base tag.
        is_hit=true
        result=["","SINGLE","DOUBLE","TRIPLE"][clampi(floori(race[-1].progress),1,3)]+" + TAG OUT"
    elif race[-1].out:result="GROUND OUT"
    elif outs>0 and (ground_out or race[-1].progress<1.0):
        result="FIELDER'S CHOICE"
    else:
        # A third-out tag can end play between bases. A target isn't a hit.
        var touched:=clampi(floori(race[-1].progress),0,4)
        is_hit=touched>0
        result=["NO HIT","SINGLE","DOUBLE","TRIPLE","HOME RUN"][touched]
        if outs>0:result+=" + TAG OUT"

func _active()->bool:
    for r in race:
        if not r.out and r.progress<r.goal:return true
    return false

func _target()->int:
    if selected>0:
        var take:=selected
        selected=0
        return take
    var best:=0
    var merit:=-INF
    for r in race:
        if r.out or r.progress>=r.goal:continue
        var b:int=r.goal
        # Asking for an extra base must never erase a force at the first one.
        if run_order!=0 and r.progress<r.origin+1 and _force(r):
            var bag:int=r.origin+1
            var force_eta:=maxf(players[receiving[bag]].distance_to(BAG[bag])/speed(receiving[bag]),_throw_seconds(pos.distance_to(BAG[bag])))+.21
            if force_eta<(bag-r.progress)/r.pace:b=bag
        var d:float=pos.distance_to(BAG[b])
        var eta:=maxf(players[receiving[b]].distance_to(BAG[b])/speed(receiving[b]),_throw_seconds(d))+.17
        var margin:float=(b-r.progress)/r.pace-eta
        var value:float=b*.5+clampf(margin,-2,1)+(4 if margin>.03 else 0)
        if value>merit:
            best=b
            merit=value
    return best

func _tag_play(bag:int)->bool:
    if bag<2:return false
    for r in race:
        if r.out or r.scored or r.goal<bag or r.progress>=bag:continue
        return not (bag==r.origin+1 and _force(r))
    return false

func tag_fraction(now:float)->float:
    return smoothstep(.025,SWEEP_SECONDS,now-secure_time)

# Local coordinates in the base path: distance back toward the incoming
# runner, then height. The shoe leads a sliding shin by up to 60 cm.
func glove_local(now:float)->Vector2:
    var u:=tag_fraction(now)
    return Vector2(REACH*u,lerpf(1.38,.14,u))

func _touches_slide(r:Dictionary)->bool:
    if thrown or owner!=receiving[towards] or players[owner].distance_to(BAG[towards])>=.05:return false
    if tag_bag!=towards or tag_owner!=owner:
        secure_time=clock
        tag_bag=towards
        tag_owner=owner
        tag_contact=false
    var glove:=glove_local(clock)
    height=glove.y
    var shoe:float=(towards-r.progress)*27.432
    var leg:=Vector2(clampf(glove.x,shoe,shoe+.60),.14)
    return shoe>0 and glove.distance_to(leg)<=CONTACT_RADIUS

func _touch():
    # A foot on the bag only retires a forced runner. A non-force needs a tag.
    for r in race:
        if r.out or r.scored or r.goal<towards or r.progress>=towards:continue
        if towards==r.origin+1 and _force(r):
            r.out=true
            outs+=1
            ground_out=true
            if prior+outs>=3:runs=0
            break
        if _touches_slide(r):
            tag_contact=true
            r.out=true
            outs+=1
            break
        # Stay on the bag with the ball until the arriving runner can be tagged.
        if (towards-r.progress)/r.pace<.56 or (was_fly and towards==4):return
        tag_bag=0
    towards=0
    held=0.0
    if prior+outs>=3 or not _active():_finish()

func _relay(dt:float):
    if thrown:
        elapsed+=dt
        var t:=minf(1,elapsed/flight_time)
        pos=launch.lerp(BAG[towards],t)
        height=1.38+4.905*flight_time*flight_time*t*(1-t)
        if t>=1:
            assert(players[receiving[towards]].distance_to(BAG[towards])<.05)
            owner=receiving[towards]
            if incoming_tag:
                tag_bag=towards
                tag_owner=owner
                secure_time=clock
                tag_contact=false
            incoming_tag=false
            held=0.0
            thrown=false
            _touch()
        return
    held+=dt
    pos=players[owner]
    height=lerpf(height,1.35,minf(dt*12,1))
    if not _active():
        _finish()
        return
    if held>.18 and towards==0:
        towards=_target()
        if towards==0:return
        if players[owner].distance_to(BAG[towards])<2.25:receiving[towards]=owner
    if towards==0:return
    if receiving[towards]==owner:
        if pos.distance_to(BAG[towards])<.05:_touch()
    elif held>.39 and players[receiving[towards]].distance_to(BAG[towards])<.05:
        tag_bag=0
        incoming_tag=_tag_play(towards)
        launch=pos
        flight_time=_throw_seconds(pos.distance_to(BAG[towards]))
        elapsed=0
        thrown=true

func _live(dt:float):
    _advance(ball,dt)
    pos=xy(ball)
    height=ball.pos.z
    var old_depth:=depth
    depth=maxf(depth,pos.length())
    var outside:=absf(pos.x)>pos.y
    # Before first/third, a bouncing ball can cross the chalk in either
    # direction. Decide at a touch (below), rest or passing the bag.
    # Beyond the bags, the first landing decides, even on a later hop.
    var grounded:=landed or height<=.041
    if grounded and depth>=BASE_DISTANCE and not outside:fair_past_bag=true
    var settled:=grounded and ball.velocity.is_zero_approx()
    var beyond_fence:=absf(pos.x)-pos.y>FOUL_LIMIT or depth>=wall(pos)
    if not fair_past_bag and outside and (beyond_fence or settled or (grounded and depth>=BASE_DISTANCE)):
        foul=true
        _finish()
        return
    if pos.length()>=wall(pos) and height>=3.0 and not landed:
        homer=true
        selected=0
        run_order=0
        _commit()
        return
    if height<=.041 and not landed:
        landed=true
        _commit()
        if run_order!=0:_order_bases()
    elif run_order==0 and landed:
        # Re-evaluate the first advance when a grounder escapes the infield.
        if (old_depth<=38.0 and depth>38.0) or (old_depth<=78.0 and depth>78.0) or (depth>112.0 and clock>6.0 and not deep_read):
            _commit()
    if clock<.16 or height>2.12:return
    for k in 9:
        if players[k].distance_to(pos)>.75:continue
        if outside and landed and not fair_past_bag:
            foul=true
            _finish()
            return
        owner=k
        if not landed:
            _caught_fly()
        return

func _decided()->bool:
    if winning_run<=0 or homer or runs<winning_run:return false
    if not was_fly and (not landed or (not fair_past_bag and owner<0)):return false
    # The run cannot stand if the defense can still complete a force third out.
    for r in race:
        if not r.out and not r.scored and r.progress<r.origin+1 and _force(r):return false
    runs=winning_run
    walkoff=true
    done=true
    bases=[null,null,null]
    is_hit=not was_fly and not ground_out
    result="WALK-OFF HIT" if is_hit else ("WALK-OFF SAC FLY" if was_fly else "WALK-OFF RUN")
    return true

func step(dt:float):
    while dt>.000001 and not done:
        var d:=minf(dt,1.0/120.0)
        clock+=d
        if homer:
            home_time+=d
            if home_time<.7:
                ball.advance(d)
                pos=xy(ball)
                height=ball.pos.z
        else:
            _defend(d)
        _run(d)
        if _decided():return
        if homer:
            if not _active():_finish()
        elif owner<0:_live(d)
        else:_relay(d)
        trail.push_back(Vector3(pos.x,pos.y,height))
        if trail.size()>13:trail.pop_front()
        dt-=d

func screen(p:Vector2,z:=0.0)->Vector2:
    var k:=1.0/(1.0+.0055*p.y)
    return Vector2(640+10.25*p.x*k,625-(6.48*p.y+6.9*z)*k)

func _park(c):
    Ground.gradient(c,0,720,Color("091e31"),Color("185853"))
    for x in range(0,1280,28):
        var y:=137.0+.00026*pow(x-640,2)
        c.draw_rect(Rect2(x,y-28,27,31),Color("203949"))
        c.draw_rect(Rect2(x,y-23,26,2),Color("7193a1"))
        for j in 4:
            var p:=Vector2(x+4+j*6,y-18+sin(x+j)*4)
            c.draw_rect(Rect2(p,Vector2(4,8)),[Color("a86a47"),Color("eee7c2"),Color("2f709b"),Color("ae3c2b")][(int(x/28)+j)%4])
    var rim:=PackedVector2Array()
    var edge:=PackedVector2Array()
    var dirt:=PackedVector2Array([screen(Vector2.ZERO)])
    for j in range(-42,43):
        var dir:=Vector2.DOWN.rotated(-j*PI/168.0)
        rim.append(screen(dir*wall(dir)))
        edge.append(screen(dir*(wall(dir)-4.3)))
        dirt.append(screen(dir*(45-24*dir.x*dir.x)))
    var pitch:=rim.duplicate()
    pitch.append(Vector2(1310,720))
    pitch.append(Vector2(-30,720))
    c.draw_colored_polygon(pitch,Color("126649"))
    c.draw_polyline(rim,Color("112b3b"),46)
    c.draw_polyline(rim,Color("225464"),36)
    c.draw_polyline(rim,Color("bf804e"),4)
    for i in range(1,85):
        var a:=rim[i-1]
        var b:=rim[i]
        c.draw_colored_polygon(PackedVector2Array([a,b,edge[i],edge[i-1]]),Color("aa6041"))
        var points:=PackedVector2Array([edge[i-1],edge[i],screen(Vector2.ZERO)])
        c.draw_colored_polygon(points,Color("167553") if i%8<4 else Color("197e55"))
    for i in [3,42,81]:
        var p:=rim[i]
        c.label(p.x-18,p.y-3,"394" if i==42 else "328",16,Color("ffde94"))
    for i in [0,84]:
        c.draw_line(rim[i],rim[i]+Vector2.UP*60,GOLD,4)
        c.draw_line(screen(Vector2.ZERO),rim[i],Color("fff6da"),2.4)
    c.draw_colored_polygon(dirt,Color("d18a54"))
    c.draw_polyline(dirt,Color("a75d3c"),3)
    var interior:=PackedVector2Array()
    for i in 5:
        var p:=screen(BAG[i])
        interior.append(p)
        if i>0:c.draw_line(screen(BAG[i-1]),p,Color("da935b"),27)
    c.draw_colored_polygon(interior.slice(0,4),Color("228857"))
    c.draw_polyline(interior,Color("d98a50"),23)
    for b in 4:
        var p:=screen(BAG[b])
        Ground.patch(c,p,Vector2(34,20) if b>0 else Vector2(57,35),Color("d48a54"))
        if b==0 or b==2:
            for side in [-1,1]:
                c.draw_line(p,p+Vector2(side*10,6),Color("f6e7bf"),3)
        if b==1 or b==3:c.draw_line(screen(Vector2.ZERO),p,Color("fff7d9"),2.6)
        c.draw_colored_polygon(PackedVector2Array([p+Vector2(-12,0),p+Vector2(0,-7),p+Vector2(12,0),p+Vector2(0,7)]),Color("fff6da"))
    var hill:=screen(Vector2(0,18.44))
    Ground.patch(c,hill,Vector2(33,19),Color("be7046"))
    Ground.patch(c,hill,Vector2(31,16),Color("e09155"))
    c.draw_rect(Rect2(hill-Vector2(9,3),Vector2(18,4)),Color("fff4db"))

func _sprite(c,atlas,region:Rect2,p:Vector2,h:float,flip:bool):
    Ground.patch(c,p,Vector2(h*.33,h*.083),Color("041c2d85"))
    c.draw_set_transform(p,0,Vector2(-1 if flip else 1,1))
    # Root each atlas at its cleat line, measured in the original untrimmed cells.
    var anchor:=Vector2(.5,.935)
    if atlas==RUN:anchor=Vector2(112.0/256,195.0/256)
    if atlas==SLIDE:anchor=Vector2(130.0/256,197.0/224)
    c.draw_texture_rect_region(atlas,Rect2(-anchor*h,Vector2(h,h)),region,c.attack_ink if atlas==RUN or atlas==SLIDE else Color.WHITE)
    c.draw_set_transform(Vector2.ZERO)

# At first base, put the receiver's lead cleat on the infield edge
# and the runner on the foul edge. The timing and bag coordinates stay
# in world space. Ease into the two stances during the final strides.
func _first_lane(progress:float)->float:
    return 1.0-smoothstep(.01,.18,absf(progress-1.0))

# Original defense.webp pocket centres in each 144px PixelLab cell.
const POCKET:=[Vector2.ZERO,Vector2(85,79),Vector2(80,76),Vector2(77,115),Vector2(75,126)]
const SOLE:=Vector2(72,134.64)
func _catch_point(bag:int)->Vector2:
    var h:float=67/(1+BAG[bag].y*.0055)
    return screen(BAG[bag])+(POCKET[1]-SOLE)*h/144.0

func _pocket_at(bag:int,now:float)->Vector2:
    var u:=tag_fraction(now)
    var lane:Vector2=(BAG[bag-1]-BAG[bag]).normalized()
    return _catch_point(bag).lerp(screen(BAG[bag]+lane*REACH)-Vector2(0,5.8),u)

# Bend the PixelLab glove arm around its pocket. Root the cleats even
# between cells, then put only the leather in front of a sliding leg.
func _tag_pose(c,foot:Vector2,h:float,u:float,center:Vector2):
    var frame:=1 if u<.27 else 3 if u<.76 else 4
    var pivot:Vector2=POCKET[frame]
    var offset:=Vector2(144*frame,0)
    var scale:=h/144.0
    var shift:=center-(foot+(pivot-SOLE)*scale)
    var vertices:=PackedVector2Array()
    var uv:=PackedVector2Array()
    var tris:=PackedInt32Array()
    for y in range(0,145,6):
        for x in range(0,145,6):
            var pt:=Vector2(x,y)
            var blend:=1.0-smoothstep(14,53,(pt-pivot).length())
            vertices.append(foot+(pt-SOLE)*scale+shift*blend)
            uv.append((offset+pt)/FIELD.get_size())
            if x and y:
                var j:=vertices.size()-1
                tris.append_array(PackedInt32Array([j-26,j-25,j,j-26,j,j-1]))
    Ground.patch(c,foot,Vector2(h*.33,h*.083),Color("041c2d85"))
    RenderingServer.canvas_item_add_triangle_array(c.get_canvas_item(),tris,vertices,
        PackedColorArray([Color.WHITE]),uv,PackedInt32Array(),PackedFloat32Array(),FIELD.get_rid())

func _leather(c,bag:int,center:Vector2,u:float):
    var frame:=1 if u<.27 else 3 if u<.76 else 4
    var pivot:Vector2=POCKET[frame]+Vector2(144*frame,0)
    var scale:float=67/(1+BAG[bag].y*.0055)/144
    var box:=Vector2(18,16)
    c.draw_texture_rect_region(FIELD,Rect2(center-box*scale*.5,box*scale),Rect2(pivot-box*.5,box))

func draw(c):
    _park(c)
    var show_tag:=tag_bag>0 and tag_owner==owner and not thrown and (towards==tag_bag or done or (towards==0 and held<.18))
    var now:=clock+exit_clock
    var sweep:=tag_fraction(now) if show_tag else 0.0
    var at_first:=0.0
    for r in race:
        at_first=maxf(at_first,_first_lane(r.progress))
    for k in 9:
        var q:Vector2=players[k]
        var p:=screen(q)
        p.x-=10.0*at_first*(1.0-smoothstep(.1,4.0,q.distance_to(BAG[1])))
        var h:=67/(1+q.y*.0055)
        var back:bool=moving[k].y>.01
        var frame:=0
        if moving[k].length()>.002:
            frame=16+(4 if back else 0)+int(last_move[k]*1.8)%4
        elif k==handler and owner<0 and q.distance_to(pos)<6.0:
            frame=clampi(5-int(q.distance_to(pos)),1,4)+(8 if height>1.1 else 0)
            if frame==12:frame=11
        elif k==owner:
            var from_back:bool=towards>0 and BAG[towards].y>q.y
            frame=(11 if was_fly else 4) if held<.07 else 6
            if was_fly and k!=handler and tag_started>=0:
                # Keep the receiving glove low while the runner slides through.
                frame=4 if done and outs>1 else 3 if held>.06 else 2
            if towards>0 and receiving[towards]!=owner:
                frame=24+(4 if from_back else 0)+(3 if thrown else clampi(int((held-.18)*12),0,1))
        elif towards>0 and k==receiving[towards]:frame=10
        if k==owner or k==handler and owner<0:
            Ground.patch(c,p,Vector2(h*.35,8),Color("ffc146bb"))
        if manual and owner<0 and k==handler and not done and not homer:
            var cursor:=p-Vector2(0,h*.96)
            var color:=Color("54ffd9") if steer.length_squared()>.001 else GOLD
            c.draw_colored_polygon(PackedVector2Array([cursor+Vector2(-10,-10),cursor+Vector2(10,-10),cursor+Vector2(0,2)]),color)
            c.draw_circle(p,24,color,false,2)
        if show_tag and k==owner:
            _tag_pose(c,p,h,sweep,_pocket_at(tag_bag,now))
            continue
        if thrown and incoming_tag and k==receiving[towards]:frame=1
        _sprite(c,FIELD,Rect2(frame%8*144,int(frame/8)*144,144,144),p,h,moving[k].x<-.005)
    for r in race:
        # Continue through the plate even after the live play ends. This
        # visual clock cannot advance the ball, change outs or add runs.
        var after_home:float=clock+exit_clock-r.arrived if r.scored else -1.0
        var leave:=after_home-(0.0 if homer else .43)
        if leave>=0.0:
            var foot:=screen(BAG[4])+Vector2(0 if homer else -15,0)
            foot+=Vector2(49,37)*leave
            if foot.y<746:
                var stride:=2+int(leave*12.0)%7
                _sprite(c,RUN,Rect2(stride*256,0,256,256),foot,79.0,false)
            continue
        var prev:=mini(3,int(r.progress))
        var u:float=r.progress-prev
        var dir:Vector2=BAG[prev+1]-BAG[prev]
        var p:=screen(BAG[prev].lerp(BAG[prev+1],u))
        p.x+=10.0*_first_lane(r.progress)
        var h:=79.0
        if r.goal>=2 and r.progress>r.goal-.14 and r.goal>r.origin and not homer:
            var index:=clampi(int((r.progress-r.goal+.14)*40),0,5)
            if r.arrived>=0:index=clampi(5+int((after_home if r.scored else clock-r.arrived)*7),5,7)
            var left:bool=BAG[r.goal].x<BAG[r.goal-1].x
            # Ease into the slide instead of jumping 15 px. The lead cleat
            # is at x=203, not the centre of the 256-pixel source cell.
            var reach:=smoothstep(0,.072,r.progress-r.goal+.14)
            var hip:=p+Vector2(1 if left else -1,0)*(203.0-130.0)*h/256.0*reach
            _sprite(c,SLIDE,Rect2(index%4*256,int(index/4)*224,256,224),hip,h,left)
        else:
            var frame:=0 if r.progress==r.goal or r.out or (tag_started>=0 and clock-tag_started<.06) else 2+int(r.progress*48)%7
            _sprite(c,RUN,Rect2(frame*256,0,256,256),p,h,dir.x<0)
    if show_tag:_leather(c,tag_bag,_pocket_at(tag_bag,now),sweep)
    if home_time<.7:
        Ground.patch(c,screen(pos),Vector2(7,3.5),Color("0008199a"))
        if owner<0 or thrown:
            for i in trail.size():
                var q:=trail[i]
                c.draw_circle(screen(Vector2(q.x,q.y),q.z),1+i*.29,Color(1,.88,.45,i*.033))
        var center:=screen(pos,height)
        if thrown and incoming_tag:
            # Keep the true path and flight time. Project the final approach
            # onto the enlarged fielder's pocket rather than knee height.
            center+=(_catch_point(towards)-screen(BAG[towards],1.38))*smoothstep(.55,1,elapsed/flight_time)
        if center.y<101:
            c.draw_line(Vector2(center.x,105),Vector2(center.x,120),GOLD,3)
            center.y=109
        if owner<0 or thrown:
            c.draw_circle(center,8,Color("061e35bb"))
            c.draw_circle(center,6,Color.WHITE)
            c.draw_arc(center,4,-1.7,1.5,8,Color("db453d"),1.4)
    c.draw_rect(Rect2(22,565,210,81),Color("0c2334ec"))
    c.label(39,596,"%.0f m    /    %.1f s" % [depth,clock],22,Color.WHITE)
    var state:="IN FLIGHT" if not landed else "LIVE BALL"
    if manual and owner<0 and handler>=0:
        state=TAG[handler]+("  /  MANUAL" if steer.length_squared()>.001 else "  /  AUTO")
    if owner>=0:state=TAG[owner]+"   /   "+("THROW %d" % towards if towards>0 else "FIELDING")
    if show_tag:state=TAG[owner]+"  /  TAG"
    if owner<0 and landed and not fair_past_bag and absf(pos.x)>pos.y:
        state=(TAG[handler]+" / " if manual else "")+"WATCH LINE"
    if homer:state="HOME RUN"
    if done:state=result
    c.label(33,629,state,16 if state.length()>14 else 20,GOLD)
    if manual and not done and not homer and selected>0:c.label(1060,575,"TARGET   %d" % selected,22,GOLD)
