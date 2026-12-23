extends Node

# Original CC0 recording bank, with the same time offsets as diamond/sound.js.
# This atlas is MPEG-1 Layer III, 48 kHz, 160 kb/s CBR (24 ms per frame).
const BANK: AudioStreamMP3 = preload("res://ballpark.mp3")
const FRAME_SIZE := 480
const FRAME_SEC := .024
const STANDS := 3.146
const LOOP_SEC := 7.63
const CROSSFADE := .70
const ROAR := 11.17
var _level := .72
var _unlocked := false
var _paused := false
var _beds: Array[AudioStreamPlayer] = []
var _clips: Array[AudioStreamMP3] = []
var _action: AudioStreamPlayer
var _cheers: AudioStreamPlayer
var _bat := 0
var _mitt := 0
var _wait := -1.0
var _strength := 0.0
var _duration := 0.0
var _roar_gain := 0.0

# Keep the MP3 bit reservoir intact. Seek into an original prefix, so a
# stalled browser cannot run on into the next unrelated recording.
func _until(sec:float) -> AudioStreamMP3:
    var clip := AudioStreamMP3.new()
    clip.data = BANK.data.slice(0, floori(sec / FRAME_SEC) * FRAME_SIZE)
    return clip

func _player() -> AudioStreamPlayer:
    var p := AudioStreamPlayer.new()
    p.playback_type = AudioServer.PLAYBACK_TYPE_STREAM
    p.volume_db = -80
    add_child(p)
    return p

func _ready():
    for i in 6:
        _clips.append(_until(.5*i+.483))
    var seats := _until(STANDS+LOOP_SEC)
    for i in 2:
        var bed := _player()
        bed.stream = seats
        _beds.append(bed)
    _action = _player()
    _cheers = _player()
    _cheers.stream = BANK
    set_process(false)

func _gain(p:AudioStreamPlayer, amount:float):
    p.volume_db = linear_to_db(maxf(.0001,amount*_level))

func _begin_bed(p:AudioStreamPlayer):
    _gain(p,0)
    p.play(STANDS)

func unlock():
    if _unlocked: return
    _unlocked = true
    pause_audio(_paused)

func set_level(value:float):
    var was_muted := _level == 0
    _level = clampf(value,0,1)
    if _level==0:
        for p in [_action,_cheers,_beds[0],_beds[1]]:
            _gain(p,0)
        reset_pitch()
    if was_muted != (_level == 0):
        pause_audio(_paused)

func pause_audio(value:bool):
    _paused = value
    for p in [_action,_cheers,_beds[0],_beds[1]]:
        p.stream_paused = value or _level == 0
    var active := _unlocked and not value and _level > 0
    if active and not _beds[0].playing and not _beds[1].playing:
        _begin_bed(_beds[0])
    set_process(active)

func reset_pitch():
    _wait = -1
    _action.stop()
    _cheers.stop()

func impact(is_hit:bool, power:float, whiff:bool):
    if not _unlocked or _paused or _level==0: return
    var energy := clampf(power,0,1)
    var clip := _bat if is_hit else 3+_mitt
    if is_hit:
        _bat = (_bat+1)%3
    else:
        _mitt = (_mitt+1)%3
    _action.stream = _clips[clip]
    _strength = .66+.25*energy if is_hit else (.37 if clip==5 else .78)
    _gain(_action,_strength)
    _action.play(clip*.5+.023)
    # A solid crack draws more noise than a foul tip. No home-run call.
    _wait = .16 if is_hit else .21
    _duration = .82+energy*1.32 if is_hit else (.88 if whiff else .55)
    _roar_gain = .14+.30*energy if is_hit else (.14 if whiff else .075)

func _position(p:AudioStreamPlayer) -> float:
    return p.get_playback_position()+AudioServer.get_time_since_last_mix()

func _process(delta:float):
    if _wait>=0:
        _wait -= delta
        if _wait<0:
            _gain(_cheers,0)
            _cheers.play(ROAR)
    if _action.playing:
        var left := _action.stream.get_length()-_position(_action)
        _gain(_action,_strength*smoothstep(0,.075,left))
    if _cheers.playing:
        var elapsed := _position(_cheers)-ROAR
        var fade := smoothstep(0,.23,elapsed)*smoothstep(0,.48,_duration-elapsed)
        _gain(_cheers,_roar_gain*fade)
        if elapsed>=_duration:
            _cheers.stop()
    if not _beds[0].playing and not _beds[1].playing:
        _begin_bed(_beds[0])
    for i in 2:
        var bed := _beds[i]
        if not bed.playing: continue
        var pos := _position(bed)-STANDS
        var remaining := LOOP_SEC-pos
        if remaining<=CROSSFADE and not _beds[1-i].playing:
            _begin_bed(_beds[1-i])
        var envelope := smoothstep(0,CROSSFADE,minf(pos,remaining))
        _gain(bed,.17*sqrt(envelope)*(.69 if _action.playing else 1.0))
