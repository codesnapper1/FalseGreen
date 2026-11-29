# Toggle Wars submission brief

**FalseGreen helps a release engineer contain a checkout regression without promoting an unreliable experiment.** The workbench reads Flagsmith results, shows which checkout failed, and stops at an explicit approval. After the approved flag change, it replays the same Enterprise and Pro identities and reports their assigned and served paths. The rollout gate remains held when experiment evidence is blocked or incomplete.

## Current event requirements

- Submit by **November 29, 2026 at 8 p.m. IST**. The form requires a public GitHub repository, an explanatory README and a short working demo. The current rules allow starting before the event and entering more than one track. [Rules](https://www.wemakedevs.org/hackathons/flagsmith/rules) · [Schedule](https://www.wemakedevs.org/hackathons/flagsmith/schedule) · [Submission portal](https://www.wemakedevs.org/hackathons/flagsmith/submit)
- Track 2 accepts a tool that uses the Flagsmith CLI, API or MCP. Its rubric emphasizes developer time saved, human approval and clear output. The added Track 4 judges a complete CLI-based Agent Skill, including token efficiency. FalseGreen’s current submission story is Track 2. [Track descriptions and scorecard](https://www.wemakedevs.org/hackathons/flagsmith)
- The organizer’s guides emphasize stable identities, instrumenting the real conversion action, checking exposure counts, and reading a credible interval alongside win probability. Demonstrate those on one checkout workflow. [Judging advice](https://www.wemakedevs.org/blogs/how-to-win-toggle-wars) · [Project ideas and setup](https://www.wemakedevs.org/blogs/toggle-wars-project-ideas-and-getting-started) · [Overlap walkthrough](https://www.wemakedevs.org/blogs/how-to-run-a-real-ab-test-with-flagsmith-experimentation) · [Flagsmith PayPal example](https://docs.flagsmith.com/experimentation/example-paypal-button)
- The kickoff description lists release controls, A/B testing, a live Flagsmith demo, and event Q&A. The kickoff transcript and partial Screen Studio review are covered in the [research report](research/toggle-wars-rules-and-judging.md). [Official kickoff](https://www.youtube.com/watch?v=wm2mKxQDpHQ) · [Experimentation demo](https://screen.studio/share/zGVJ4wBv)

## Public participant observations

- Stillform chose product opens because demo users rarely complete checkout. A commenter asked how the same user stays assigned and what evidence would justify a call. FalseGreen’s proof should keep the same identities visible across both reads and label any scripted traffic as synthetic. [Stillform write-up and discussion](https://dev.to/hatif03/i-built-a-clothing-store-to-run-my-first-real-ab-test-4e76)
- Spot the Bug published a hypothesis and reported that its early interval crossed zero. In FalseGreen, show the interval beside the point estimate and explain whether it supports a lift claim. A checkout recovery only verifies containment for the tested identities. [Spot the Bug write-up](https://dev.to/doomsage/i-hid-bugs-in-javascript-on-purpose-and-let-strangers-find-them-theres-a-live-ab-test-underneath-hi9)

## Record the Track 2 demo

1. **0:00–0:20** Show the test environment and synthetic traffic label. Open Flagsmith, show the containment flag off, and point to the experiment result and snapshot time.
2. **0:20–0:55** Run FalseGreen. Show the affected Enterprise checkout, the passing Pro checkout, and the exposure gap. Briefly explain any inconclusive interval.
3. **0:55–1:25** Review the exact flag and scope, approve the change, and verify the resulting flag value in Flagsmith.
4. **1:25–1:55** Show the same two identities after the change. Explain why the experiment may still be on hold after Enterprise recovers. Show the copied evidence receipt.
5. **1:55–2:15** If measured, show the manual and assisted times and disclose the trial order and setup. Run the [matched operator timing trial](timing-trial.md) with a human operator using the same alert, baseline, identities and completion criteria. A single trial pair is directional evidence, especially when the second run benefits from familiarity.

The sandbox is the instant review path. A connected recording requires a real Flagsmith test environment, and a time-saving claim requires two measured operator trials.
