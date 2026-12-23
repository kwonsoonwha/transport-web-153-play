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

func submitted():
    if gl==null or ticket!=null or timeouts>=2:return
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
