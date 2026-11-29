"""Generate Edge voice and word-aligned captions. Run from the video folder."""
import asyncio, json, re, subprocess, sys
from pathlib import Path
from captioning import polish, subtitles
sys.path.insert(0, str(Path(".work/python").resolve()))
import edge_tts

refined = "--refined" in sys.argv
sales = "--sales" in sys.argv
launch = "--launch" in sys.argv
prefix = "refined-" if refined else "sales-" if sales else "launch-" if launch else ""
scenes = json.loads(Path(f"{prefix}narration.json").read_text())
script = " ".join(s[2] for s in scenes)
words = []
take = f".work/{prefix}voice.mp3"
async def speak():
    with open(take, "wb") as out:
        async for item in edge_tts.Communicate(script, "en-US-GuyNeural", boundary="WordBoundary", rate="+8%" if refined else "+0%").stream():
            if item["type"] == "audio":
                out.write(item["data"])
            if item["type"] == "WordBoundary":
                words.append([item["text"], item["offset"]/1e7, (item["offset"]+item["duration"])/1e7])
asyncio.run(speak())
def normalize(t): return re.sub("[^a-z0-9]", "", t.lower())
runtime = 40 if refined else 41 if sales else 43 if launch else 118
speed = words[-1][2]/(runtime-3)
delay = 0.27 if prefix else 0.45
voice = f".work/{prefix}voice.wav" if prefix else "public/voice.wav"
subprocess.run(["ffmpeg","-loglevel","error","-y","-i",take,"-af",f"atempo={speed},adelay={round(delay*1000)},apad","-t",str(runtime),"-ar","48000",voice],check=True)
chars = []
for token,lo,hi in words:
    norm = normalize(token)
    chars.extend([(lo+(hi-lo)*i/len(norm),lo+(hi-lo)*(i+1)/len(norm)) for i in range(len(norm))])
assert normalize(script) == "".join(normalize(w[0]) for w in words), "Speech word boundaries differ from script"
scale = lambda s: round(delay+s/speed, 3)
cursor = 0
cues = []
beats = []
for scene,title,prose in scenes:
    beats.append({"id":scene, "title":title,"start":0 if not beats else round(scale(chars[cursor][0])*30)})
    caption = ""
    for w in prose.split():
        if not caption: start = chars[cursor][0]
        caption = (caption+" "+w).strip()
        cursor += len(normalize(w))
        if len(caption)>39 or w.endswith((".","?","!")):
            cues.append({"text":caption,"from":scale(start),"to":scale(chars[cursor-1][1])})
            caption = ""
cues = polish(cues)
Path(f"src/{prefix}timing.json").write_text(json.dumps({"scenes":beats,"captions":cues,"duration":runtime*30},indent=2))
Path(f"{prefix.rstrip('-') or 'demo'}.srt").write_text(subtitles(cues), encoding="utf-8")
print(len(script.split()), "words,", len(cues), "captions,", runtime, "seconds")
