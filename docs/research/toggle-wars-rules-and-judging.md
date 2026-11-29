# Toggle Wars research · November 28, 2026

## Rules and judging

| Question | Current answer |
|---|---|
| When does submission close? | November 29 at 8 p.m. IST. The official schedule, rules and FAQ agree. |
| What is required? | A public GitHub repo, a README explaining setup and Flagsmith usage, and a short working demo. Teams have one to four members and each member registers. |
| Does pre-event work count? | The current rules explicitly permit building ahead of the start. |
| Can we enter multiple tracks? | Yes. The current rules allow it. At 40:05 in the kickoff, the host said a project can win only one. |
| What changed since the early articles? | The official page now lists four tracks. The added $500 Agent Skills track requires a complete Flagsmith CLI workflow in Agent Skills format and evaluates token efficiency and safety. |
| What matters for Track 2? | Actual CLI, API or MCP usage, real developer time saved, human approval, and clear output. The general scorecard also considers impact, creativity and the video. |
| Is deployment required? | At 27:39 in the kickoff, the host said deployment helps and that a working demo and repository suffice. The current written rules list those artifacts and no hosting requirement. |

[Rules](https://www.wemakedevs.org/hackathons/flagsmith/rules) · [Schedule](https://www.wemakedevs.org/hackathons/flagsmith/schedule) · [Scorecard](https://www.wemakedevs.org/hackathons/flagsmith) · [Submission page](https://www.wemakedevs.org/hackathons/flagsmith/submit)

## Official video evidence

The public kickoff is 41 minutes long. The English auto-generated transcript includes both the product walkthrough and Q&A. Timestamps below point to the relevant discussion.

| Time | What the speakers demonstrated or clarified | Implication for FalseGreen |
|---|---|---|
| [2:03](https://www.youtube.com/watch?v=wm2mKxQDpHQ&t=123s) | The host describes the four common judging criteria and says scores and feedback will be public. | Make every claim legible with one reproducible run. |
| [7:27](https://www.youtube.com/watch?v=wm2mKxQDpHQ&t=447s) | A project defines flags reused across environments. The experiment warehouse is configured per environment. | Show the same named test environment in Flagsmith and FalseGreen, and keep replay traffic away from production results. |
| [12:05](https://www.youtube.com/watch?v=wm2mKxQDpHQ&t=725s) | Experiment setup covers a hypothesis, flag, audience, enrollment, split and metric. | Show the existing split and outcome metric before reviewing containment. |
| [14:36](https://www.youtube.com/watch?v=wm2mKxQDpHQ&t=876s) | The official swag shop prints the assigned variant. Changing identities changes the bucket opportunity. Visiting checkout records exposure; completing it records conversion. | A checkout screen, variant, and per-identity outcome explain more than a chart alone. Keep the two verification identities stable. |
| [16:42](https://www.youtube.com/watch?v=wm2mKxQDpHQ&t=1002s) | The presenter discloses seeded traffic and explains the interval and exposure history after 1,500 exposures. | Label synthetic replay explicitly. Display the observed split and uncertainty beside the operator decision. |
| [18:05](https://www.youtube.com/watch?v=wm2mKxQDpHQ&t=1085s) | A live banner disappears after a flag flip and refresh without a deploy. | Open Flagsmith after approval and verify checkout only after the application observes the new value. |
| [23:03](https://www.youtube.com/watch?v=wm2mKxQDpHQ&t=1383s) | An attendee proposes natural-language experiment setup with human approval. The sponsor discusses CLI and MCP. The host asks entrants to disclose the tools they used. | Setup automation is an expected idea. Differentiate through evidence-driven containment and disclose the development tools in the submission. |
| [24:48](https://www.youtube.com/watch?v=wm2mKxQDpHQ&t=1488s) | Exposure and conversion can occur in different parts of an app when linked correctly. The host confirms simulated users are allowed for the experiment track. | Show how replay identities link exposure and conversion. Keep dry-run probes out of measurement traffic. |
| [32:54](https://www.youtube.com/watch?v=wm2mKxQDpHQ&t=1974s) | The sponsor confirms CLI use, discusses local polling versus remote evaluation, and covers fallback behavior. | A flag write and an application readback are separate evidence. A propagation delay is distinct from a failed write. |
| [36:23](https://www.youtube.com/watch?v=wm2mKxQDpHQ&t=2183s) | Traits describe an identity. Segments use those traits to target cohorts. | Explain whether a scope comes from Flagsmith targeting or the application's checkout rule. FalseGreen’s Enterprise fallback is enforced in the application. |
| [38:53](https://www.youtube.com/watch?v=wm2mKxQDpHQ&t=2333s) | The sponsor emphasizes an interesting metric and real value. The host confirms multiple track entries and one win per project. | Lead with the protected checkout outcome and evidence of operator time saved. |

The separate Screen Studio recording played in the browser and its opening shows the sample shop beside Flagsmith and a debug console. The 7:24 player reported no caption tracks. Review of that recording was partial. The resource page’s demo repository link returned 404 during the review. [Screen Studio demo](https://screen.studio/share/zGVJ4wBv) · [Official resources](https://www.wemakedevs.org/hackathons/flagsmith/resources)

## Organizer and sponsor reading

| Source | Technical or submission lesson |
|---|---|
| [How to Win Toggle Wars](https://www.wemakedevs.org/blogs/how-to-win-toggle-wars) | Budget two to three minutes for the video. Show Flagsmith doing real work and the human approving. Validate persistent identity, both exposure arms, a conversion tied to the actual success action, and a multivariate flag configured from the start. Use a guardrail and disclose uncertainty. |
| [Project Ideas and Getting Started](https://www.wemakedevs.org/blogs/toggle-wars-project-ideas-and-getting-started) | Prove the full flag-to-event loop and run identical variations once to see natural noise. An interval watcher, PR reviewer and gradual rollout assistant are already suggested ideas. An end-to-end incident workflow is a stronger differentiator. |
| [What a Feature Flag Actually Does](https://www.wemakedevs.org/blogs/what-a-feature-flag-actually-does) | Flags can hold config or act as kill switches. Local evaluation polls and depends on the traits passed in, while remote evaluation resolves through the service. Demonstrate actual readback and choose fallback behavior deliberately. |
| [Overlap A/B test](https://www.wemakedevs.org/blogs/how-to-run-a-real-ab-test-with-flagsmith-experimentation) | The organizer's 502 scripted visitors produced a reported 84% win probability and a +14.9% lift with a range of −14.1% to +44%. The author would keep collecting. This is a direct example of synthetic ingestion working while the product decision remains unresolved. |
| [Flagsmith PayPal case](https://docs.flagsmith.com/experimentation/example-paypal-button) | Keep the hypothesis, eligibility, exposure and conversion event explicit. A full checkout metric can answer the business question, but the observed user path is what establishes whether the instrumentation matches the design. |
| [Flagsmith Bayesian guide](https://www.flagsmith.com/blog/bayesian-a-b-testing) | Win probability concerns direction. A credible interval describes plausible effect sizes. Risk tolerance and the cost of choosing incorrectly are separate inputs to a release decision. |
| [Product management guide](https://www.flagsmith.com/blog/ab-testing-product-management) | Agree on rollback and kill criteria ahead of launch. Overlapping changes can undermine a clean control. FalseGreen should explain why its cohort error threshold blocks a rollout. |
| [Flagsmith signup dogfooding](https://www.flagsmith.com/blog/dogfooding-experimentation) | Only visitors who first try a personal email experience the tested difference. Defining the exposed population correctly is part of the integration. Show which checkout identities actually enter the affected path. |
| [Statistics glossary](https://docs.flagsmith.com/experimentation/statistics) | Flagsmith already detects aggregate sample-ratio mismatch and quarantines identities that cross arms. It withholds conversion inference below 50 identities and five conversions per arm. A local fallback estimate can surface numbers that Flagsmith intentionally withholds. Review that difference before using it in a judge demo. |
| [Coding-agent setup](https://docs.flagsmith.com/experimentation/set-up-with-a-coding-agent) · [CLI reference](https://docs.flagsmith.com/integrating-with-flagsmith/CLI) | Sponsor tooling already covers provisioning and wiring. FalseGreen's contribution begins when a running experiment needs investigation and a guarded response. |

## Public participant observations

- **Stillform** picked product opens because checkout events would be sparse in a short demo and withheld the variants to reduce visitor priming. A commenter asked whether assignments persist and what sample would justify a decision. [Participant write-up and discussion](https://dev.to/hatif03/i-built-a-clothing-store-to-run-my-first-real-ab-test-4e76)
- **Spot the Bug** published a directional prediction in advance, measured whether the next paired answer was correct, and disclosed that enrollment was low and its interval crossed zero. [Participant write-up](https://dev.to/doomsage/i-hid-bugs-in-javascript-on-purpose-and-let-strangers-find-them-theres-a-live-ab-test-underneath-hi9)
- **Jason Torres’s WebStorm plugin** described gutter toggles, flag value editing, autocomplete, flag creation, and live experiment results on self-hosted Flagsmith. This is evidence of another strong integration surface. Its public post describes work in progress. [Public post reposted by the organizer](https://teapaw.org/WeMakeDevs)

The participant sources are public examples. Discord discussions and an exhaustive catalogue of submissions were outside the verified coverage.

## What the research changes for FalseGreen

1. **Make the sponsor integration observable.** The most valuable missing artifact is a connected capture that follows one named test environment from upstream experiment and flag state to approved write and two application readbacks. The repository currently supplies a replay script and requires configured cohort telemetry and a checkout validator. A clean setup and the recorded readback are the proof.
2. **Separate reliability, effect and recovery in the pitch.** Allocation mismatch means the observed split needs investigation. An interval spanning zero means the observed lift is inconclusive. An Enterprise 422-to-200 transition establishes recovery for the test identity. Each has a different source and implication. A passing integrity gate should never be presented as statistical evidence of an Express win.
3. **Prove the blast radius with stable evidence.** Show both synthetic identities, their assignments, the served checkout before and after, the exact flag, and the current experiment split. The Pro check is the comparison that makes a targeted containment claim testable. Explain that the application rule applies the fallback to Enterprise accounts that require VAT, and that two probes verify those test cases.
4. **Use a reproducible benchmark.** The same alert, environment, snapshot, operator completion criteria and access conditions should apply to both trials. A single fixed-order pair measures those sessions and includes a learning effect. Record more pairs with alternating order if available. Claims about operator time require human timings.
5. **Finish the judging artifacts before broadening scope.** A connected two-minute walkthrough and a public repo with a repeatable setup address substantially more of the rubric than another dashboard or speculative Track 4 entry. Start the recording with the broken checkout, show the approval, and end with the recovery and remaining hold.
