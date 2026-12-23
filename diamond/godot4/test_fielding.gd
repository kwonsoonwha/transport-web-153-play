extends SceneTree
const Practice=preload("res://field_practice.gd")
func _init():
    var field:=Practice.new(load("res://art/defense.webp").get_image())
    var errors:=0
    for role in 7:
        var min_area:=INF
        var peak:=0.0
        var active:={}
        var last:=Vector2.ZERO
        var outcomes:=[]
        for steer in [0,1,-1]:
            field.select(role)
            field.target=steer
            field.reset()
            for i in 350:
                field.advance(1.0/240)
                if field.t<0 or field.t>.54:continue
                if field.t>.005:peak=maxf(peak,field.ball().distance_to(last))
                last=field.ball()
                field.pose_leather()
                var g:=field.glove
                if steer==0:
                    for j in 14:
                        if g.rig.bends[j]>.12:active[j]=true
                    for k in range(0,g.tris.size(),3):
                        var a:=g.vertices[g.tris[k]]
                        var b:=g.vertices[g.tris[k+1]]
                        var c:=g.vertices[g.tris[k+2]]
                        min_area=minf(min_area,(b-a).cross(c-a))
                    if field.t>.43 and last!=field.free_hand(field.t,true):errors+=1
                elif not field.caught:
                    if field.ball()!=field.incoming(field.t):errors+=1
                    for v in g.rig.bends:
                        if v!=0:errors+=1
            outcomes.append(field.caught)
        if outcomes!=[true,false,false] or active.size()!=14 or min_area<=0 or peak>3:errors+=1
        print(field.ROLES[role]," catches=",outcomes," hinges=",active.size()," min area=",min_area," peak=",peak)
        for lane in [-1,1]:
            for steer in [-1,0,1]:
                field.select(role)
                field.target=steer
                field.lane=lane
                field.reset()
                for n in 55:field.advance(.01)
                if field.caught!=(lane==steer):
                    errors+=1
                    print("mismatch ",role," lane=",lane," input=",steer," caught=",field.caught)
    print("failures=",errors)
    quit(int(errors>0))
