extends RefCounted

# A slow WebGL driver can accept a string of frames before displaying the first.
# Fence the submitted pitch, never the input. Poll without blocking the browser.
const STALL_MS := 1800
const SIGNALED := 0x911A
const COMPLETE := 0x911C
const WAITING := 0x911B
const GPU_COMMANDS_COMPLETE := 0x9117
var gl
var ticket
var submitted_ms := 0
var held := false
var previous_frame := -1
var timeouts := 0

func attach():
    if not OS.has_feature("web"):return
    var document=JavaScriptBridge.get_interface("document")
    if document==null:return
    var canvas=document.getElementById("canvas")
    if canvas!=null:gl=canvas.getContext("webgl2")

func supported()->bool:
    return gl!=null and timeouts<2

func submitted():
    if not supported() or ticket!=null:return
    ticket=gl.fenceSync(GPU_COMMANDS_COMPLETE,0)
    if ticket==null:
        gl=null
        return
    gl.flush()
    submitted_ms=Time.get_ticks_msec()

func clear():
    if held:
        RenderingServer.set_render_loop_enabled(true)
        held=false
    if ticket!=null:
        gl.deleteSync(ticket)
        ticket=null
    previous_frame=-1

func behind()->bool:
    if ticket==null:return false
    var frame:=Engine.get_process_frames()
    if previous_frame==frame:return held
    previous_frame=frame
    var status:=int(gl.clientWaitSync(ticket,0,0))
    if status==WAITING and Time.get_ticks_msec()-submitted_ms<STALL_MS:
        if not held and RenderingServer.is_render_loop_enabled():
            RenderingServer.set_render_loop_enabled(false)
            held=true
        return held
    clear()
    if status==SIGNALED or status==COMPLETE:
        timeouts=0
    elif status==WAITING:
        timeouts+=1
    else:
        gl=null
    return false

# Only real physics ticks spent waiting for the previous image may be replayed.
# Discard excess time on stalls, input, pause and changes of play.
var deferred_ticks:=0

func ticks(waiting:bool)->int:
    if waiting:
        deferred_ticks=mini(7,deferred_ticks+1)
        return 0
    var due:=1+deferred_ticks if supported() else 1
    deferred_ticks=0
    return due

func step_limit(t:float,meeting:float,window:float)->int:
    # Keep a view of the ball in the fingers and of its departure.
    if t>=-.033 and t<.033:return 3
    if t<meeting-.16:return 8
    # Four views across a normal contact window. Keep narrow pitches at
    # the old two-tick limit. Each fixed 120 Hz tick advances flight by .005s.
    if window<=0.0:return 4
    return clampi(floori(window*1.2/(4*.005)),2,4)
