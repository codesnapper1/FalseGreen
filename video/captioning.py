"""Keep short sentence endings together and display experiment counts as numerals."""
def typeset(text):
    for spoken, printed in [
        ("one hundred seventy eight", "178"),
        ("one hundred seventy two", "172"),
        ("one hundred five", "105"),
        ("seventy three", "73"),
    ]:
        text = text.replace(spoken, printed)
    return text

def polish(cues):
    result = []
    for cue in cues:
        previous = result[-1] if result else None
        if previous and not previous["text"].endswith((".", "?", "!")):
            joined = typeset(previous["text"]+" "+cue["text"])
            if len(joined) <= 72 and cue["to"]-previous["from"] <= 5.5:
                previous.update(text=joined, to=cue["to"])
                continue
        result.append(dict(cue, text=typeset(cue["text"])))
    return result

def stamp(seconds):
    ms = round(seconds*1000)
    return f"{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}"

def subtitles(cues):
    return "\n\n".join(f"{i+1}\n{stamp(c['from'])} --> {stamp(c['to'])}\n{c['text']}" for i,c in enumerate(cues))+"\n"

if __name__ == "__main__":
    import json
    from pathlib import Path
    path = Path("src/timing.json")
    data = json.loads(path.read_text())
    data["captions"] = polish(data["captions"])
    path.write_text(json.dumps(data,indent=2))
    Path("demo.srt").write_text(subtitles(data["captions"]),encoding="utf-8")
