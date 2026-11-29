"""Stereo score, built around the eight spoken beats and the actual approval click."""
import array, math, wave
from pathlib import Path

def score(scenes, duration, approval_offset):
    tau = 2*math.pi
    hz = 24000
    starts = {s["id"]:s["start"]/30 for s in scenes}
    length = duration/30
    left,right = (array.array("f",[0])*round(length*hz) for _ in range(2))
    def hit(at, seconds, freq, decay, gain, pan=0, fall=0, grit=0):
        first = max(0,round(at*hz))
        for j in range(min(round(seconds*hz),len(left)-first)):
            d=j/hz
            fade=math.exp(-d*decay)*min(1,j/35)
            tone=math.sin(tau*(freq*d+fall*(1-math.exp(-d*17))/17))
            dust=math.sin(j*2.647)*math.sin(j*.716)*math.sin(j*1.414)
            sample=gain*fade*((1-grit)*tone+grit*dust)
            left[first+j]+=sample*(1-pan)*.75
            right[first+j]+=sample*(1+pan)*.75
    # Aggregate glow, fracture, fragment impact and the successful Pro lane.
    hit(.32,1.0,216,4,.08,fall=135)
    hit(4.05,1.1,56,4,.16,fall=90)
    for i in range(7):
        hit(5.45+i*.048,.24,800+i*180,19,.084-i*.007,pan=.62-i*.13,grit=.78)
    hit(6.14,.85,554,5.0,.048,pan=.55)
    # Read-only tools tick quietly. The operator signs with a mechanical click and a resolving interval.
    for offset,pitch in [(0.55,750),(1.55,875),(3.1,970)]:
        hit(starts["proposal"]+offset,.10,pitch,38,.06,pan=-.3,grit=.34)
    at=starts["approval"]+approval_offset
    hit(at,.12,1020,38,.21,grit=.55)
    hit(at+.045,.68,369.99,5.8,.10,pan=-.22)
    hit(at+.18,.88,554.37,5.2,.085,pan=.23)
    hit(starts["receipt"]+.38,.73,660,5.8,.055,pan=-.3)
    hit(starts["receipt"]+.65,.75,830.61,6,.042,pan=.3)
    hit(starts["gate"]+2.65,.27,130,20,.14,grit=.68)
    hit(starts["gate"]+2.71,1.15,63,4,.13,fall=56)
    hit(starts["end"]+2.75,1.4,329.63,2.8,.052)
    hit(starts["end"]+2.88,1.7,493.88,2.6,.045,pan=.24)
    output=array.array("h")
    for i in range(len(left)):
        t=i/hz
        env=min(1,t/1.1,(length-t)/2.0)
        phase=t%1.52
        tension=.022 if t<starts["receipt"] or starts["evidence"]<=t<starts["end"] else .009
        pulse=tension*math.exp(-phase*8)*math.sin(tau*95*phase)
        drone=.017*math.sin(tau*55*t)+.007*math.sin(tau*82.41*t+.3)
        shimmer=.0035*math.sin(tau*164.81*t+.6*math.sin(.4*t))
        output.extend((round(32767*(drone+pulse+shimmer+left[i])*env),round(32767*(drone+pulse+.0035*math.sin(tau*164.83*t+.55)+right[i])*env)))
    with wave.open(str(Path("public/bed.wav")),"wb") as out:
        out.setparams((2,2,hz,0,"NONE","NONE"));out.writeframes(output.tobytes())
