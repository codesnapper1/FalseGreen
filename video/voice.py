"""Generate Edge voice and word-aligned captions. Run from the video folder."""
import asyncio, json, re, subprocess, sys
from pathlib import Path
from captioning import polish, subtitles
sys.path.insert(0, str(Path(".work/python").resolve()))
import edge_tts

scenes = json.loads(Path("narration.json").read_text())
script = " ".join(s[2] for s in scenes)
words = []
async def speak():
    with open(".work/voice.mp3", "wb") as out:
        async for item in edge_tts.Communicate(script, "en-US-GuyNeural", boundary="WordBoundary").stream():
            if item["type"] == "audio":
                out.write(item["data"])
            if item["type"] == "WordBoundary":
                words.append([item["text"], item["offset"]/1e7, (item["offset"]+item["duration"])/1e7])
asyncio.run(speak())
def normalize(t): return re.sub("[^a-z0-9]", "", t.lower())
runtime = 118
speed = words[-1][2]/115
subprocess.run(["ffmpeg","-loglevel","error","-y","-i",".work/voice.mp3","-af",f"atempo={speed},adelay=450,apad","-t",str(runtime),"-ar","48000","public/voice.wav"],check=True)
chars = []
for token,lo,hi in words:
    norm = normalize(token)
    chars.extend([(lo+(hi-lo)*i/len(norm),lo+(hi-lo)*(i+1)/len(norm)) for i in range(len(norm))])
assert normalize(script) == "".join(normalize(w[0]) for w in words), "Speech word boundaries differ from script"
scale = lambda s: round(0.45+s/speed, 3)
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
Path("src/timing.json").write_text(json.dumps({"scenes":beats,"captions":cues,"duration":runtime*30},indent=2))
Path("demo.srt").write_text(subtitles(cues), encoding="utf-8")
print(len(script.split()), "words,", len(cues), "captions,", runtime, "seconds")
