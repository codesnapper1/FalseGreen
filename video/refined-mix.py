"""Build the stereo mix and normalize to -14 LUFS for the short film."""
import array
import json
import math
from pathlib import Path
import re
import subprocess
import wave

work = Path(".work")
edit = json.loads(Path("src/refined-timing.json").read_text())
scene_starts = {s["id"]: s["start"]/30 for s in edit["scenes"]}
duration = edit["duration"]/30
rate = 24000
def cue_time(anchor):
    if anchor in scene_starts:
        return scene_starts[anchor]
    return next(cue["from"] for cue in edit["captions"] if cue["text"].startswith(anchor))

events = [(name, cue_time(anchor)+offset, gain) for name, anchor, offset, gain, *_ in json.loads(Path("refined-sound.json").read_text())]
sources = {name: work/f"refined-{name}.mp3" for name, _, _ in events}
sources = {name: file for name, file in sources.items() if file.is_file()}
length = round(rate*duration)
left,right = (array.array("f",[0.0])*length for _ in range(2))
tau = math.tau

def add_hit(at, duration, gain, pan, sound):
    start = round(at*rate)
    for i in range(min(round(duration*rate), length-start)):
        t = i/rate
        value = gain*sound(t,i)*min(1,i/34)
        left[start+i] += value*(1-pan)
        right[start+i] += value*(1+pan)

def noise(i):
    return math.sin(i*2.37)*math.sin(i*1.86)*math.sin(i*.917)

def click(freq, decay):
    return lambda t,i: (math.sin(tau*freq*t)*.42+noise(i)*.58)*math.exp(-t*decay)

def note(freq, decay):
    return lambda t,i: (math.sin(tau*freq*t)+.13*math.sin(tau*freq*2*t))*math.exp(-t*decay)

for name, at, gain in events:
    if name in sources:
        continue
    gain *= .8
    if name == "paper":
        for index in range(5):
            add_hit(at+index*.032,.17,.10*gain,(-1)**index*.18,click(510+index*70,43))
    elif name in ("stamp","break","hold"):
        fundamental = {"stamp":115,"break":75,"hold":53}[name]
        add_hit(at,.24,.24*gain,0,note(fundamental,15))
        add_hit(at,.16,.18*gain,.14,click(fundamental*8,31))
        if name == "hold":
            add_hit(at+.075,.32,.19*gain,-.1,note(48,13))
    elif name == "sweep":
        add_hit(at,.37,.13*gain,.30,lambda t,i: (noise(i)*.6+math.sin(tau*(140*t+580*t*t))*.4)*math.sin(math.pi*t/.37)**2)
    else:
        a,b = {"approve":(392,587),"verify":(523,784),"brand":(330,494)}[name]
        add_hit(at,.13,.13*gain,-.18,click(1440,40))
        add_hit(at+.046,.46,.13*gain,-.22,note(a,9))
        add_hit(at+.145,.48,.115*gain,.22,note(b,8))

samples = array.array("h")
hold = next(at for name,at,_ in events if name=="hold")
question = cue_time("Would you ship")
for index in range(length):
    time=index/rate
    beat = time % (60/116)
    side = time % (30/116)
    fade = min(1, time/.075, (duration-time)/.95)
    duck = .12 if hold-.44 < time < hold+.16 or question-.12 < time < question+.27 else 1
    root = 65.4 if scene_starts["receipt"] <= time < scene_starts["gate"] else 55
    kick = .127*math.sin(tau*(61*beat+7*(1-math.exp(-beat*22))))*math.exp(-beat*15)*min(1,beat*260)
    bass = .061*math.sin(tau*root*time)*(.50+.5*math.exp(-beat*7))
    shaker = .037*noise(index)*math.exp(-side*48)
    tone = .017*math.sin(tau*root*3*time+.5*math.sin(time))*math.exp(-side*5)
    center = duck*(kick+bass+shaker)
    samples.extend([round(32767*fade*(center+tone+left[index])),round(32767*fade*(center-tone+right[index]))])
with wave.open(str(work/"refined-bed.wav"),"wb") as output:
    output.setparams((2,2,rate,0,"NONE","NONE"))
    output.writeframes(samples.tobytes())

inputs = ["-i", work/"refined-voice.wav", "-i", work/"refined-bed.wav"]
filters = ["[0:a]highpass=f=75,acompressor=threshold=0.18:ratio=2:attack=7:release=90,volume=1.68,pan=stereo|c0=c0|c1=c0[voice]"]
tracks = ["[voice]","[1:a]"]
for name,at,gain in events:
    if name in sources:
        index=len(inputs)//2
        inputs += ["-i",sources[name]]
        filters.append(f"[{index}:a]volume={gain*.8},adelay={round(at*1000)}:all=1[s{index}]")
        tracks.append(f"[s{index}]")
filters.append("".join(tracks)+f"amix=inputs={len(tracks)}:normalize=0,alimiter=limit=0.87")
raw = work/"refined-unmastered.wav"
subprocess.run(["ffmpeg","-v","error","-y",*inputs,"-filter_complex",";".join(filters),"-ar","48000","-t",str(duration),raw],check=True)
target = "loudnorm=I=-14:TP=-1.4:LRA=7"
stats = subprocess.run(["ffmpeg","-hide_banner","-i",raw,"-af",target+":print_format=json","-f","null","-"],check=True,capture_output=True,text=True).stderr
measure = json.loads(re.search(r'\{[^{}]*"input_i"[^{}]*\}',stats).group())
master = target+f":measured_I={measure['input_i']}:measured_TP={measure['input_tp']}:measured_LRA={measure['input_lra']}:measured_thresh={measure['input_thresh']}:offset={measure['target_offset']}:linear=true"
subprocess.run(["ffmpeg","-v","error","-y","-i",raw,"-af",master,"-ar","48000","-c:a","aac","-b:a","192k","public/refined-mix.m4a"],check=True)
