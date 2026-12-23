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
    d.gl=gpu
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
    d=Display.new()
    d.gl=gpu
    gpu.status=0x911D
    d.submitted()
    check(not d.behind() and d.gl==null and gpu.live==0,"lost context")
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
    c.queue_free()
    await process_frame
    print("pitch display failures ",failures)
    quit(1 if failures else 0)
