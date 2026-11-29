"""Mix the launch voice, original pulse bed and available ElevenLabs cues."""
import array
import json
import math
from pathlib import Path
import subprocess
import sys
import wave

work = Path(".work")
cut = "sales" if "--sales" in sys.argv else "launch"
timeline = json.loads(Path(f"src/{cut}-timing.json").read_text())
start = {scene["id"]: scene["start"]/30 for scene in timeline["scenes"]}
duration = timeline["duration"]/30
rate = 24000
beat = 60/105
hit_times = {
    "break": 2.65 if cut == "sales" else 1.15,
    "approve": start["approval"] + (4.15 if cut == "sales" else 2.5),
    "hold": start["gate"] + (1.43 if cut == "sales" else 0),
}
effect_paths = {name: work/f"{cut}-{name}.mp3" for name in hit_times}
available_effects = {name: path for name, path in effect_paths.items() if path.is_file()}
fallback_hits = [(name, at) for name, at in hit_times.items() if name not in available_effects]
samples = array.array("h")
for index in range(round(duration*rate)):
    time = index/rate
    phase = time % beat
    fade = min(1, time/.12, (duration-time)/1.35)
    duck = .12 if hit_times["hold"]-.34 < time < hit_times["hold"]+.11 else 1
    root = 55 if time < start["receipt"] else 65.41
    sweep = math.sin(math.tau*(58*phase+5*(1-math.exp(-phase*26))))
    kick = .084*sweep*math.exp(-phase*17)*min(1,phase*350)
    low = .043*math.sin(math.tau*root*time)
    hats = .03*math.sin(index*2.647)*math.sin(index*.716)*math.exp(-(time%(beat/2))*56)
    center = duck * (kick + low + hats)
    for name, onset in fallback_hits:
        offset = time-onset
        if 0 <= offset < 0.42:
            frequency = 1620 if name == "approve" else 87
            center += .18*math.sin(math.tau*frequency*offset)*math.exp(-offset*24)
    wide = .011*math.sin(math.tau*root*2*time+.2*math.sin(time))
    samples.extend((round(32767*fade*(center+wide)),round(32767*fade*(center-wide))))
with wave.open(str(work/f"{cut}-bed.wav"), "wb") as bed:
    bed.setparams((2,2,rate,0,"NONE","NONE"))
    bed.writeframes(samples.tobytes())

inputs = ["-i",work/f"{cut}-voice.wav","-i",work/f"{cut}-bed.wav"]
filters = ["[0:a]highpass=f=70,acompressor=threshold=0.14:ratio=2:attack=10:release=100,volume=1.13,pan=stereo|c0=c0|c1=c0[v]"]
tracks = ["[v]","[1:a]"]
for name, path in available_effects.items():
    index = len(inputs)//2
    inputs += ["-i",path]
    filters.append(f"[{index}:a]volume=0.39,adelay={round(hit_times[name]*1000)}:all=1[s{index}]")
    tracks.append(f"[s{index}]")
filters.append("".join(tracks)+f"amix=inputs={len(tracks)}:normalize=0,alimiter=limit=0.89")
subprocess.run(["ffmpeg","-v","error","-y",*inputs,"-filter_complex",";".join(filters),"-ar","48000","-ac","2","-t",str(duration),"-c:a","aac","-b:a","192k",f"public/{cut}-mix.m4a"],check=True)
