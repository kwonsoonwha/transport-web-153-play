extends SceneTree

const Display=preload("res://pitch_display.gd")
class FakeGL:
    var status:=Display.WAITING
    var live:=0
    var checks:=0
    var flushes:=0
    func fenceSync(_mode,_flags):
        live+=1
        return live
    func flush():
        flushes+=1
    func clientWaitSync(_ticket,_flags,timeout):
        checks+=1
        assert(timeout==0)
        return status
    func deleteSync(_ticket):
        live-=1

var failures:=0
func check(ok:bool,label:String):
    if not ok:
        failures+=1
        printerr("FAIL ",label)
func _init():
    run.call_deferred()
func run():
    var d=Display.new()
    var gpu=FakeGL.new()
    d.submitted()
    check(not d.behind(),"missing context")
    check(not d.supported(),"missing sync uses baseline rate")
    d.gl=gpu
    for i in 30:check(d.ticks(true)==0,"held")
    check(d.ticks(false)==8 and d.ticks(false)==1,"bounded catch-up")
    for i in 3:d.ticks(true)
    check(d.ticks(false)==4,"only elapsed ticks")
    d.submitted()
    d.submitted()
    check(gpu.live==1 and gpu.flushes==1,"only one fence")
    check(d.behind() and d.behind() and gpu.checks==1,"one poll per frame")
    check(not RenderingServer.is_render_loop_enabled(),"no duplicates")
    await process_frame
    await process_frame
    gpu.status=Display.COMPLETE
    check(not d.behind() and gpu.live==0 and RenderingServer.is_render_loop_enabled(),"resume")
    gpu.status=Display.WAITING
    d.submitted()
    d.behind()
    d.clear()
    check(gpu.live==0 and RenderingServer.is_render_loop_enabled(),"pause or exit")
    for i in 2:
        d.submitted()
        d.submitted_ms-=Display.STALL_MS+1
        check(not d.behind() and gpu.live==0,"timeout")
    d.submitted()
    check(gpu.live==0 and not d.behind(),"fallback")
    check(not d.supported(),"timeout fallback rate")
    d=Display.new()
    d.gl=gpu
    gpu.status=0x911D
    d.submitted()
    check(not d.behind() and d.gl==null and gpu.live==0,"lost context")
    check(not d.supported(),"error fallback rate")
    var c=load("res://bullpen.tscn").instantiate()
    root.add_child(c)
    c.set_physics_process(false)
    c.volume(0)
    c.league.rng.seed=2
    c.league.begin(c)
    c.league.deliver(c)
    while c.time<c.meeting-.085:c.league.advance(c,1.0/120)
    check(c.tracking_pitch(),"human batter")
    c.toggle_pause()
    check(not c.tracking_pitch(),"paused")
    c.toggle_pause()
    c.league.side=1
    check(not c.tracking_pitch(),"AI")
    c.league.side=0
    c.fire()
    check(not c.tracking_pitch(),"swing")
    var shots:=0
    var min_views:=99
    var min_release:=99
    var min_departure:=99
    for seed_value in range(1,21):
        for hard in [false,true]:
            c.league.begin(c)
            c.league.rng.seed=seed_value
            c.league.power=hard
            c.league.deliver(c)
            var views:=0
            var release:=0
            var departure:=0
            var crossing:float=c.meeting
            # Saturate every screen budget. Run the original fixed physics
            # steps even when drawing at the slowest supported rate.
            while c.time<crossing:
                var used:=0
                while c.time<crossing and used<d.step_limit(c.time,crossing,c.league.locked_window):
                    c.league.advance(c,1.0/120)
                    used+=1
                if c.time>=-.033 and c.time<0:release+=1
                if c.time>=0 and c.time<.033:departure+=1
                if absf((crossing-c.time)/.60-.134)<c.league.locked_window:views+=1
            check(is_equal_approx(c.league.locked_window,c.league.guide_window(c.pitch.sample(crossing))),"locked stance")
            check(release>=1 and departure>=1,"hand-off views")
            min_release=mini(min_release,release)
            min_departure=mini(min_departure,departure)
            if c.league.locked_window>=.034:
                min_views=mini(min_views,views)
                check(views>=4,"contact views")
                shots+=1
    check(shots>0,"tested reachable pitches")
    print("pitches 40, reachable windows >=34ms ",shots," min views ",min_views," hand-off ",min_release,"/",min_departure)
    c.queue_free()
    await process_frame
    print("pitch display failures ",failures)
    quit(1 if failures else 0)
