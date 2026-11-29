"""Generate the launch voice and effects using the connected ElevenLabs account."""
import base64
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

from captioning import polish, subtitles

def credential():
    if os.environ.get("ELEVENLABS_API_KEY"):
        return os.environ["ELEVENLABS_API_KEY"]
    for path in (Path("../.env.local"), Path(".env.local"), Path("../.env"), Path(".env")):
        if path.exists():
            for line in path.read_text(encoding="utf-8-sig").splitlines():
                name, sep, value = line.partition("=")
                if sep and name.strip() == "ELEVENLABS_API_KEY":
                    return value.strip().strip("\"'")
    raise SystemExit("Set ELEVENLABS_API_KEY in the gitignored project .env.local.")

def synthesize(path, payload, key):
    request = Request(
        "https://api.elevenlabs.io/v1/" + path,
        data=json.dumps(payload).encode(),
        headers={"xi-api-key": key, "Content-Type": "application/json"},
    )
    try:
        with urlopen(request, timeout=55) as result:
            return result.read()
    except HTTPError as error:
        raise SystemExit(f"ElevenLabs returned HTTP {error.code} for {path.split('/')[0]}.")
    except URLError:
        raise SystemExit("ElevenLabs could not be reached from this workspace.")

def write_timing(scenes, script, alignment, speed, cut, runtime):
    spoken = "".join(alignment["characters"])
    if spoken != script:
        raise ValueError("ElevenLabs alignment differs from the original script")
    start = alignment["character_start_times_seconds"]
    end = alignment["character_end_times_seconds"]
    scale = lambda time: round(0.27 + time/speed, 3)
    beats, cues, position = [], [], 0
    for identifier, title, prose in scenes:
        beats.append({"id": identifier, "title": title, "start": 0 if not beats else round(scale(start[position])*30)})
        first, fragment = 0, ""
        for word in re.finditer(r"\S+", prose):
            if not fragment:
                first = position + word.start()
            fragment = (fragment + " " + word[0]).strip()
            if len(fragment) >= 34 or word[0].endswith((".", "?", "!")):
                cues.append({"text": fragment, "from": scale(start[first]), "to": scale(end[position + word.end() - 1])})
                fragment = ""
        position += len(prose) + 1
    captions = polish(cues)
    Path(f"src/{cut}-timing.json").write_text(json.dumps({"scenes": beats, "captions": captions, "duration": runtime*30}, indent=2))
    Path(f"{cut}.srt").write_text(subtitles(captions), encoding="utf-8")

cut = "refined" if "--refined" in sys.argv else "sales" if "--sales" in sys.argv else "launch"
runtime = {"refined":40,"sales":41,"launch":43}[cut]
scenes = json.loads(Path(f"{cut}-narration.json").read_text())
script = " ".join(scene[2] for scene in scenes)
work = Path(".work")
work.mkdir(exist_ok=True)
saved = work/f"eleven-{cut}-response.json"
key = credential()
if not saved.exists():
    voice = quote(os.environ.get("FALSEGREEN_ELEVENLABS_VOICE_ID", "onwK4e9ZLuTAKqWW03F9"), safe="")
    result = synthesize("text-to-speech/"+voice+"/with-timestamps?output_format=mp3_44100_128",
        {"text": script, "model_id": "eleven_multilingual_v2",
         "voice_settings": {"stability": 0.40, "similarity_boost": 0.75, "style": 0.28, "use_speaker_boost": True}}, key)
    saved.write_bytes(result)
response = json.loads(saved.read_bytes())
alignment = response["alignment"]
speed = alignment["character_end_times_seconds"][-1]/(runtime-3)
write_timing(scenes, script, alignment, speed, cut, runtime)
take = work/f"eleven-{cut}.mp3"
take.write_bytes(base64.b64decode(response["audio_base64"]))
subprocess.run(["ffmpeg","-v","error","-y","-i",take,"-af",f"atempo={speed},adelay=270,apad","-t",str(runtime),"-ar","48000",work/f"{cut}-voice.wav"],check=True)
if "--voice-only" not in sys.argv:
    if cut == "refined":
        cues = json.loads(Path("refined-sound.json").read_text())
        prompts = [(cue[0],cue[4]) for cue in cues if len(cue)==5]
    else:
        prompts = [
            ("break", "A clean confirmation beep glitches into one tactile glass snap and short bass hit."),
            ("approve", "One mechanical switch click followed by a muted two-note confirmation."),
            ("hold", "A heavy steel gate latch closes with a deep dry clack and short bass hit."),
        ]
    for name, prompt in prompts:
        path = work/f"{cut}-{name}.mp3"
        if not path.exists():
            path.write_bytes(synthesize("sound-generation?output_format=mp3_44100_128",
                {"text": prompt, "duration_seconds": 0.75, "model_id": "eleven_text_to_sound_v3", "prompt_influence": 0.55}, key))
