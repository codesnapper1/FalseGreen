"""Generate synchronized Edge TTS voiceover, timing JSON, SRT captions, and -14 LUFS audio mix for FalseGreenCinematic."""
import array
import asyncio
import json
import math
import re
import subprocess
import sys
import wave
from pathlib import Path

sys.path.insert(0, str(Path(".work/python").resolve()))
import edge_tts
from captioning import polish, subtitles

FPS = 30
DURATION_SEC = 36
TOTAL_FRAMES = DURATION_SEC * FPS
RATE = 24000
TAU = math.tau

work = Path(".work")
work.mkdir(exist_ok=True)

scenes = json.loads(Path("cinematic-narration.json").read_text(encoding="utf-8"))
script = " ".join(s[2] for s in scenes)
raw_mp3 = work / "cinematic-voice.mp3"
words_json = work / "cinematic-words.json"
tts_only = "--tts-only" in sys.argv
mix_only = "--mix-only" in sys.argv

if not mix_only:
    words = []

    async def speak():
        with open(raw_mp3, "wb") as out:
            comm = edge_tts.Communicate(script, "en-US-GuyNeural", boundary="WordBoundary", rate="+6%")
            async for item in comm.stream():
                if item["type"] == "audio":
                    out.write(item["data"])
                elif item["type"] == "WordBoundary":
                    words.append([item["text"], item["offset"] / 1e7, (item["offset"] + item["duration"]) / 1e7])

    asyncio.run(speak())
    words_json.write_text(json.dumps(words), encoding="utf-8")
    if tts_only:
        print(f"TTS saved: {len(words)} words")
        sys.exit(0)
else:
    words = json.loads(words_json.read_text(encoding="utf-8"))


def normalize(t):
    return re.sub(r"[^a-z0-9]", "", t.lower())


assert normalize(script) == "".join(normalize(w[0]) for w in words), "Word boundaries mismatch script"

# Fit speech cleanly into ~33.6s inside a 36s video (leaving 0.35s lead-in and ~2.0s clean end card hold)
delay = 0.35
target_speech_end = 33.6
raw_end = words[-1][2]
speed = max(0.92, min(1.22, raw_end / (target_speech_end - delay)))

voice_wav = work / "cinematic-voice.wav"
subprocess.run(
    [
        "ffmpeg",
        "-loglevel",
        "error",
        "-y",
        "-i",
        str(raw_mp3),
        "-af",
        f"atempo={speed:.5f},adelay={round(delay * 1000)},apad",
        "-t",
        str(DURATION_SEC),
        "-ar",
        str(RATE),
        str(voice_wav),
    ],
    check=True,
)

chars = []
for token, lo, hi in words:
    norm = normalize(token)
    if not norm:
        continue
    for i in range(len(norm)):
        chars.append((lo + (hi - lo) * i / len(norm), lo + (hi - lo) * (i + 1) / len(norm)))

scale = lambda s: round(delay + s / speed, 3)
cursor = 0
cues = []
beats = []

for scene_id, title, prose in scenes:
    start_sec = 0.0 if not beats else scale(chars[cursor][0])
    beats.append({"id": scene_id, "title": title, "start": 0 if not beats else max(1, round(start_sec * FPS) - 4)})
    caption = ""
    start = 0.0
    for w in prose.split():
        if not caption:
            start = chars[cursor][0]
        caption = (caption + " " + w).strip()
        cursor += len(normalize(w))
        if len(caption) > 38 or w.endswith((".", "?", "!")):
            cues.append({"text": caption, "from": scale(start), "to": scale(chars[cursor - 1][1])})
            caption = ""

cues = polish(cues)
timing_out = {"scenes": beats, "captions": cues, "duration": TOTAL_FRAMES, "fps": FPS}
Path("src/cinematic-timing.json").write_text(json.dumps(timing_out, indent=2), encoding="utf-8")
Path("falsegreen-cinematic.srt").write_text(subtitles(cues), encoding="utf-8")
print(f"Generated voice & timing: {len(words)} words, speed={speed:.3f}, scenes={[b['start'] for b in beats]}")

# Synthesize crisp modern synth bed + tactile motion-graphics SFX
scene_starts = {b["id"]: b["start"] / FPS for b in beats}
sfx_spec = json.loads(Path("cinematic-sound.json").read_text(encoding="utf-8"))
events = [(name, scene_starts[sc] + offset, gain) for name, sc, offset, gain in sfx_spec if sc in scene_starts]

length = round(RATE * DURATION_SEC)
left = array.array("f", [0.0]) * length
right = array.array("f", [0.0]) * length


def add_hit(at, dur, gain, pan, fn):
    start = round(at * RATE)
    if start < 0 or start >= length:
        return
    for i in range(min(round(dur * RATE), length - start)):
        t = i / RATE
        v = gain * fn(t, i) * min(1.0, i / 28.0)
        left[start + i] += v * (1.0 - pan)
        right[start + i] += v * (1.0 + pan)


def noise(i):
    return math.sin(i * 2.71) * math.sin(i * 1.93) * math.sin(i * 0.87)


def note(freq, decay):
    return lambda t, i: (math.sin(TAU * freq * t) + 0.16 * math.sin(TAU * freq * 2 * t)) * math.exp(-t * decay)


def click(freq, decay):
    return lambda t, i: (math.sin(TAU * freq * t) * 0.45 + noise(i) * 0.55) * math.exp(-t * decay)


for name, at, gain in events:
    g = gain * 0.72
    if name == "dot":
        add_hit(at, 0.14, 0.20 * g, 0.0, note(880, 28))
    elif name == "tick":
        add_hit(at, 0.09, 0.18 * g, 0.15, click(1850, 52))
    elif name in ("whoosh", "flash"):
        dur = 0.34 if name == "whoosh" else 0.42
        add_hit(
            at,
            dur,
            (0.14 if name == "whoosh" else 0.22) * g,
            0.22,
            lambda t, i, d=dur: (noise(i) * 0.65 + math.sin(TAU * (120 * t + 640 * t * t)) * 0.35)
            * math.sin(math.pi * t / d) ** 2,
        )
    elif name == "impact":
        add_hit(at, 0.28, 0.28 * g, 0.0, note(72, 14))
        add_hit(at, 0.15, 0.16 * g, -0.1, click(640, 34))
    elif name == "brand":
        add_hit(at, 0.46, 0.15 * g, -0.2, note(392, 8.5))
        add_hit(at + 0.09, 0.52, 0.14 * g, 0.2, note(587.3, 7.5))
    elif name == "approve":
        add_hit(at, 0.11, 0.15 * g, -0.15, click(1520, 42))
        add_hit(at + 0.04, 0.46, 0.15 * g, -0.2, note(440, 9.0))
        add_hit(at + 0.14, 0.50, 0.14 * g, 0.2, note(659.25, 8.0))
    elif name == "chime":
        add_hit(at, 0.38, 0.15 * g, -0.18, note(523.25, 10.5))
        add_hit(at + 0.08, 0.44, 0.15 * g, 0.18, note(783.99, 9.0))
    elif name == "hold":
        add_hit(at, 0.34, 0.30 * g, 0.0, note(55, 11.0))
        add_hit(at, 0.18, 0.22 * g, 0.12, click(480, 28))
        add_hit(at + 0.07, 0.36, 0.20 * g, -0.1, note(46, 10.0))

# Tight 120 BPM editorial pulse bed (ducks cleanly during the "hold" climax)
hold_at = next((at for name, at, _ in events if name == "hold"), 26.0)
samples = array.array("h")
for idx in range(length):
    t = idx / RATE
    beat = t % 0.50  # 120 BPM quarter
    eighth = t % 0.25
    fade = min(1.0, t / 0.08, (DURATION_SEC - t) / 1.1)
    duck = 0.12 if hold_at - 0.35 < t < hold_at + 0.28 else 1.0
    if t < scene_starts["brand"]:
        root = 55.0
    elif t < scene_starts["verify"]:
        root = 61.74
    elif t < scene_starts["gate"]:
        root = 65.41
    else:
        root = 55.0
    kick = 0.115 * math.sin(TAU * (58 * beat + 7 * (1 - math.exp(-beat * 24)))) * math.exp(-beat * 15) * min(1.0, beat * 260)
    sub = 0.056 * math.sin(TAU * root * t) * (0.48 + 0.52 * math.exp(-beat * 7))
    hat = 0.032 * noise(idx) * math.exp(-eighth * 50)
    shimmer = 0.016 * math.sin(TAU * root * 3 * t + 0.4 * math.sin(t)) * math.exp(-eighth * 5.5)
    center = duck * (kick + sub + hat)
    l_val = max(-0.98, min(0.98, fade * (center + shimmer + left[idx])))
    r_val = max(-0.98, min(0.98, fade * (center - shimmer + right[idx])))
    samples.extend([round(32767 * l_val), round(32767 * r_val)])

bed_wav = work / "cinematic-bed.wav"
with wave.open(str(bed_wav), "wb") as out:
    out.setparams((2, 2, RATE, 0, "NONE", "NONE"))
    out.writeframes(samples.tobytes())

raw_mix = work / "cinematic-unmastered.wav"
subprocess.run(
    [
        "ffmpeg",
        "-v",
        "error",
        "-y",
        "-i",
        str(voice_wav),
        "-i",
        str(bed_wav),
        "-filter_complex",
        "[0:a]highpass=f=80,acompressor=threshold=0.18:ratio=2.2:attack=6:release=85,volume=1.65,pan=stereo|c0=c0|c1=c0[v];[v][1:a]amix=inputs=2:normalize=0,alimiter=limit=0.88",
        "-ar",
        "48000",
        "-t",
        str(DURATION_SEC),
        str(raw_mix),
    ],
    check=True,
)

target = "loudnorm=I=-14:TP=-1.4:LRA=7"
stats = subprocess.run(
    ["ffmpeg", "-hide_banner", "-i", str(raw_mix), "-af", target + ":print_format=json", "-f", "null", "-"],
    check=True,
    capture_output=True,
    text=True,
).stderr
measure = json.loads(re.search(r'\{[^{}]*"input_i"[^{}]*\}', stats).group())
master = (
    target
    + f":measured_I={measure['input_i']}:measured_TP={measure['input_tp']}:measured_LRA={measure['input_lra']}"
    + f":measured_thresh={measure['input_thresh']}:offset={measure['target_offset']}:linear=true"
)
subprocess.run(
    ["ffmpeg", "-v", "error", "-y", "-i", str(raw_mix), "-af", master, "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "public/cinematic-mix.m4a"],
    check=True,
)
print("Built public/cinematic-mix.m4a successfully")
