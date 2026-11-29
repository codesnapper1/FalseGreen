# The Green Lie

[Watch the cinematic film](demo.mp4) · [Plain cut](demo-plain.mp4) · [Subtitles](demo.srt)

The opening green check fractures into the two customers hidden inside an aggregate checkout result. Follow Enterprise and Pro through a scoped proposal, operator approval, application readback, and the separate decision to hold rollout.

### What was filmed

The workbench inserts are 1920×1080 Playwright recordings of the functioning local sandbox. The pointer, review action, and resulting receipt were captured together. The human-approval diagram describes the connected operator workflow. The Flagsmith results panel is an illustrated view of a separate, saved connected replay. At film verification, the Management API still returned the same counts and marked its result stale.

| Evidence | Source |
| --- | --- |
| Enterprise Express rejected, Standard accepted. Pro Express accepted before and after. | Recorded workbench receipt |
| 178 assigned to Express, 105 exposure events deliberately omitted, 73 queued | [Connected replay in the project README](../README.md#the-incident) |
| 73 Express and 172 Control exposures, against a planned 50/50 split | Flagsmith experiment result and configuration, checked through the [Management API integration](../src/lib/flagsmith/integration.ts) |

### Edit or render

From this folder, install Node.js 22+ and FFmpeg on your path. The edit includes the recorded workbench plate, final audio mix, fonts, and word-aligned scene timings. Rendering from those assets requires no API keys.

```sh
npm ci
npm run prepare:frames
npm run studio
npm run render -- TheGreenLie demo.mp4 --codec=h264 --audio-codec=aac --crf=20 --max-rate=4800k --buffer-size=9600k
```

[Narration](narration.json) · [Composition](src/index.jsx) · [Motion graphics](src/Art.jsx) · [Screen inserts and experiment scenes](src/Scenes.jsx) · [Sound design](score.py)

For a new take, start the production build in sandbox mode at `127.0.0.1:3054`, install Playwright's FFmpeg encoder and Chrome, then run `node capture.cjs`. To regenerate the voice, install Python 3.12 and `edge-tts==7.3.1`, create `.work/`, then run `python voice.py` and `python plain.py`. The second command assembles the mixed sound, screen plate, and fallback film from the captured take. Run the render command above to export the cinematic version.
