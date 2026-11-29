"""Assemble the fallback film from the recorded workbench and Edge word timings."""
from pathlib import Path
import json, subprocess
from score import score

work = Path(".work")
timing = json.loads(Path("src/timing.json").read_text())
shots = json.loads((work/"shots.json").read_text())
scenes = timing["scenes"]
fps = 30
def run(args):
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *map(str,args)], check=True)
def time(t):
    cs = round(t*100)
    return f"{cs//360000:01}:{cs//6000%60:02}:{cs//100%60:02}.{cs%100:02}"
def event(style, t, end, text):
    return f"Dialogue: 0,{time(t)},{time(end)},{style},,0,0,0,,{text}\n"
styles = """[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
ScaledBorderAndShadow: yes
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Caption,Arial,44,&H00F6F8F6,&H00F6F8F6,&H00111110,&H00111110,0,0,0,0,100,100,0,0,1,2,0,2,72,72,32,1
Style: Header,Arial,44,&H00F6F8F6,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,0,0,7,75,50,26,1
Style: Label,Consolas,27,&H00A5DFC2,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,1,0,1,0,0,9,50,75,38,1
Style: Card,Arial,82,&H00F6F8F6,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,0,0,5,70,70,55,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
events = ""
clips=[]
for i,scene in enumerate(scenes):
    id=scene["id"]
    start=scene["start"]/fps
    end=(scenes[i+1]["start"] if i+1<len(scenes) else timing["duration"])/fps
    length=end-start
    filename=f"{id}.mp4"
    clips.append(f"file '{filename}'")
    events+=event("Header",start,end,scene["title"])
    if id in shots:
        s=shots[id]
        until=next(v for v in shots.values() if v>s)
        rate=max(1,min(2.3,(length-0.15)/(until-s)))
        run(["-ss",s,"-t",until-s,"-i",work/"workbench.webm","-vf",f"setpts={rate}*PTS,fps=30,crop=1420:970:250:0,scale=1296:886,pad=1920:1080:312:88:color=0x080e10,tpad=stop_mode=clone:stop_duration={length}","-frames:v",round(length*fps),"-an","-c:v","libx264","-preset","veryfast","-crf","17","-pix_fmt","yuv420p",work/filename])
        events+=event("Label",start,end,"FALSEGREEN  /  SANDBOX RECORDING")
    else:
        run(["-f","lavfi","-i","color=c=0x080e10:s=1920x1080:r=30","-frames:v",round(length*fps),"-c:v","libx264","-preset","veryfast","-crf","17",work/filename])
        if id=="evidence":
            events+=event("Label",start,end,"FLAGSMITH  /  SAVED CONNECTED REPLAY")
            events+=event("Card",start,start+length*.59,r"178 assigned   /   105 omitted   /   73 queued")
            events+=event("Card",start+length*.59,end,r"73 Express   /   172 Control")
        else:
            events+=event("Card",start,end,r"Approval isn't proof.\NReadback is.")
events+="".join(event("Caption",c["from"],c["to"],c["text"]) for c in timing["captions"])
(work/"plain.ass").write_text(styles+events,encoding="utf-8-sig")
(work/"clips.txt").write_text("\n".join(clips)+"\n")
run(["-f","concat","-safe","0","-i",work/"clips.txt","-c","copy","public/workbench.mp4"])
click=min(2.3,(scenes[4]["start"]-scenes[3]["start"])/fps/(shots["receipt"]-shots["approval"]))*2.4
score(scenes,timing["duration"],click)
run(["-i","public/voice.wav","-i","public/bed.wav","-filter_complex","[0:a]pan=stereo|c0=c0|c1=c0[n];[n][1:a]amix=inputs=2:normalize=0,alimiter=limit=0.94","-ar","48000","public/mix.wav"])
run(["-i","public/mix.wav","-c:a","aac","-b:a","160k","public/mix.m4a"])
run(["-i","public/workbench.mp4","-i","public/mix.wav","-vf","ass=.work/plain.ass","-c:v","libx264","-preset","veryfast","-crf","19","-c:a","aac","-b:a","160k","-movflags","+faststart","-t","118","demo-plain.mp4"])
