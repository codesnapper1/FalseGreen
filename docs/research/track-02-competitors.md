# Toggle Wars Track 02 research

## Official criteria

WeMakeDevs evaluates whether Flagsmith does meaningful work in the project, the project solves a real problem, the approach is creative, and the video explains the problem and implementation. Track 02 specifically looks for CLI, API, or MCP use, real developer time saved, human approval for changes, and readable output. The published deadline is **November 29, 2026 at 8 p.m. IST**. A public repository, README and short working demo are required. [Scorecard](https://www.wemakedevs.org/hackathons/flagsmith) · [Rules](https://www.wemakedevs.org/hackathons/flagsmith/rules) · [Organizer judging guide](https://www.wemakedevs.org/blogs/how-to-win-toggle-wars)

## Ten public competitors

GitHub repository search for `"Toggle Wars" Flagsmith "Track 02"` returned 14 matches during this review. The entries below come from repository descriptions and README claims. Track labels are self-reported and this sample does not establish final submission or judging status.

| Entry | What the README shows |
|---|---|
| [FlagGate](https://github.com/vishwanath-24/flag-gate) | Natural-language copilot, policy gates, production approval and emergency rollback via MCP. |
| [Gavel](https://github.com/RAK2315/gavel) | The closest competitor on statistics. Reads experiment results and exposures through MCP, refuses a tempting winner with sample-ratio mismatch, and completes an eligible rollout after named approval. Its README links real approval and cleanup evidence. |
| [Ship the Winner](https://github.com/DesignMaster-Solutions/ship-the-winner) | CLI Agent Skill with a sealed approval digest, real synthetic SDK traffic, and approved experiment completion. |
| [Flagsmith Sentinel](https://github.com/kbytehub0x/flagsmith-sentinel) | MCP lifecycle agent that checks completed experiments and proposes code cleanup while preserving the winning path. |
| [Flag Janitor](https://github.com/ArjunAJ7/flag-janitor) | Stale-flag analysis and reviewable cleanup PRs. Shows an active experiment being skipped. |
| [FlagPilot by Jaw1jennaira](https://github.com/Jaw1jennaira/flagpilot) | Natural language to an experiment plan, hash-bound approval, MCP tools, and SDK traffic simulation. |
| [Flag Health Agent](https://github.com/AkshitTrivedi/flag-health-agent) | Pre-launch instrumentation checks, exposure/conversion identity matching, Bayesian decision policy, and stale flag cleanup. |
| [Studio Experiment Pilot](https://github.com/sarthakguptatech7/studio-experiment-pilot) | Exact-plan approvals and an evidence workbench. The documented hosted rehearsal uses fixed synthetic scenarios and local inference. |
| [Flag Pilot by qinheyi](https://github.com/qinheyi/flag-pilot) | PR-to-rollout tooling with deterministic percentage segments, health gates, automatic rollback and stale-flag cleanup. |
| [FlagRadius](https://github.com/GGGODLIN/flagradius) | Split-privilege MCP guard, segment blast-radius checks and readback reconciliation. A close competitor on mutation safety. |

**Crowded in the public sample:** natural language to flags or experiments, stale-flag cleanup, release autopilot, and generic approval workflows. Sample-ratio vetoes and blast-radius checks also have credible competition. The strongest opening for FalseGreen is connecting the point where recorded exposures diverge with an approved containment and observable application recovery in the same incident. Competitor READMEs surveyed did not demonstrate that full chain.

## Flagsmith coverage and less visible capabilities

| Surface | What it supports | Opportunity from this sample |
|---|---|---|
| [Experimentation](https://docs.flagsmith.com/experimentation) and [statistics](https://docs.flagsmith.com/experimentation/statistics) | Environment-scoped experiments, exposure and conversion attribution, Bayesian inference, sample-ratio mismatch and excluded identities. | Gavel already reads native SRM and exposures. The sampled READMEs did not show a reconciled assignment → queue → warehouse trace, an excluded-identity counter linked to a bounded investigation, or a containment-era measurement cut. |
| [CLI](https://docs.flagsmith.com/integrating-with-flagsmith/CLI) | Explicit project/environment targeting, JSON and jq output, identity evaluation, raw API access. | Competitors already use JSON plans and environment-scoped mutations. Use identity checks at the application boundary and show expected versus observed behavior for protected accounts. |
| [MCP](https://docs.flagsmith.com/integrating-with-flagsmith/mcp-server) | Experiment reads, project feature and segment listings, versioned state operations and plan-dependent change-request and release-pipeline tools. | MCP and approval are common. The sample showed little evidence of joining versioned flag state with independently observed application decisions and a measurement cut. |
| [Management REST API](https://docs.flagsmith.com/integrating-with-flagsmith/flagsmith-api-overview/management-api) and [segments](https://docs.flagsmith.com/flagsmith-concepts/segments) | Scoped access to projects, environments, feature state and targeting. Identity overrides precede segment overrides and environment defaults. | FlagRadius already guards cross-environment segment changes. Less visible opportunities include paired shadow identities, customer-cohort evidence tied to a real guardrail, and read-only divergence diagnosis across Flagsmith and application reads. |

These are gaps in the public descriptions reviewed. A private or undocumented implementation could already cover them.

## Judge score before this upgrade

| Criterion | Score | Reason |
|---|---:|---|
| Impact | 8/10 | A checkout outage in a valuable plan is concrete. A measured developer-time comparison is still missing. |
| Originality | 7/10 | Scoped recovery with the release still held is distinctive. SRM warnings and approval gates have direct competitors. |
| Depth of Flagsmith usage | 9/10 | Real experiment API reads, SDK evaluation, managed event ingestion, and a verified CLI flag update. Integration still assumes the checkout contract. |
| Safety and human approval | 9/10 | Exact proposal review, drift checks and receipt recovery. Local authentication uses shared credentials and the server uses one persistent SQLite host. |
| Demo quality | 8/10 | The connected run proves Enterprise recovery and the unaffected Pro path. The submission still needs a short recording and clear placement of the exposure evidence. |

Five ways FalseGreen could lose:

1. A competitor supplies matched operator timings while FalseGreen only has technical evidence and a sandbox timer.
2. The pitch leads with SRM detection, which Flagsmith and Gavel already demonstrate.
3. The recording hides the real Flagsmith write or leaves the viewer guessing why rollout remains held after recovery.
4. Synthetic cohort results or two test identities are presented as evidence of production-wide impact.
5. A judge cannot reproduce the connected setup quickly, or assumes a thin, hard-coded checkout use case is a general-purpose platform.

## Twelve upgrade candidates

Each reveal is intended to occur within the first 30 seconds of the feature walkthrough. Estimates assume the existing workbench and a configured Flagsmith test environment. Differentiation refers to the public sample above.

| # | Upgrade and Flagsmith primitive | Visible first 30 seconds | Buyer and value | Effort |
|---|---|---|---|---:|
| **1** | **Exposure trace** using real experiment results and a reconciled synthetic assignment ledger | Show 178 Express assignments becoming 73 queued and 73 recorded exposures | Experimentation on-call can distinguish a bucketing question from a measurement question | **2–3 h** |
| 2 | **Shadow identity twins**, SDK or CLI evaluation across two fixed segment traits | Change a single trait between synthetic twins and show who takes the fallback | Release QA can prove targeting boundaries | 4 h |
| 3 | **Override precedence receipt**, scoped CLI read plus application probes | Show an identity override defeating a segment rule and the proposed write paused | Platform teams avoid surprises after approval | 4 h |
| 4 | **Containment-era evidence cut**, experiment snapshot and receipt timestamps | An approval timestamp marks which measurements predate the fix | Experiment owners avoid reading pre-fix losses as post-fix results | 5 h |
| 5 | **Flicker witness**, Flagsmith excluded-identity evidence and replay history | Highlight that repeat exposures crossed arms and the warehouse excluded them | Experiment teams diagnose unstable identity integrations | 5 h |
| 6 | **A/A calibration receipt**, duplicate experiment arms and native results | Two identical experiences show an apparent leader and wide uncertainty | New experimentation teams can validate instrumentation before trusting a test | 5 h |
| 7 | **High-value plan veto**, native experiment totals reconciled to plan outcomes | Show pooled lift next to a failed Enterprise guardrail and a held rollout | Revenue and release owners can protect low-volume, valuable accounts | 3 h |
| 8 | **Version drift witness**, Flagsmith REST feature-version reads around approval | A changed version ID invalidates an otherwise identical-looking proposal | Platform teams prevent approvals against changed configuration | 5 h |
| 9 | **Freshness budget**, experiment snapshot age alongside application readbacks | Checkout passes while one stale feed keeps the gate held | Release automation teams avoid reusing expired proof | 3 h |
| 10 | **Metric direction rehearsal**, experiment primary and guardrail definitions | A favorable conversion rise and unfavorable error rise produce different outcomes | Analytics teams catch polarity and threshold mistakes before release | 5 h |
| 11 | **Cross-environment identity check**, scoped CLI reads and checkout adapter | The same fixture behaves differently in staging and development with the observed values shown | QA can locate configuration drift without changing either environment | 5 h |
| 12 | **Rollback readiness probe**, live CLI evaluation plus read-only alternate checkout validation | Show whether the fallback path would pass before enabling it | Incident commanders can assess containment before committing a change | 4 h |

The unconventional candidates are 1, 2, 4, 5, and 6. **Build 1.** It has the best demo impact for the effort because the real replay and cohort reconciliation already exist. It also answers the question Gavel’s refusal raises in this scenario: where did the skew enter? The evidence identifies the omission stage for the labeled replay. Equal aggregate counts provide reconciliation at the count level; exhaustive event delivery and production root cause require identity-level evidence.

## README reference review

- **ControlAnything**, first place in the Meta hackathon Indie track, gives judges a short simulation route, names what to look for, and labels recorded fixtures. FalseGreen adopts a runnable sandbox path and labels its screenshot separately from the connected evidence. [ControlAnything README](https://github.com/Apolotary/controlanything#readme) · [Official results](https://dev.meta.ai/resources/blog/meet-the-winners-of-the-meta-global-ai-developer-hackathon)
- **Gatekeeper**, second in the same track, presents entry points with an evidence trail. **Video2URDF**, fifth in that track, points to verified failure and recovery examples. FalseGreen links the walkthrough and puts the flag and checkout readbacks beside the rollout decision. [Gatekeeper README](https://github.com/lb2002/gatekeeper#readme) · [Video2URDF README](https://github.com/SungHyunC/video2urdf#readme)
- **oqed**, the event's Best Agentic Use Case winner, publishes slow and inconclusive benchmark rows alongside wins. FalseGreen shows both matched timing pairs and links the protocol and publication timestamps. [oqed README](https://github.com/IgnacioSearles/oqed#readme)
- The highly starred **Ollama**, **Playwright**, and **LocalStack** repositories provide concrete first commands and route more advanced work to linked documentation. FalseGreen keeps the sandbox commands and the steps to verify the result in the root README and links the full connected setup. [Ollama README](https://github.com/ollama/ollama#readme) · [Playwright README](https://github.com/microsoft/playwright#readme) · [LocalStack README](https://github.com/localstack/localstack#readme)
- GitHub's README guidance covers purpose, usefulness, getting started, and further help. Liu, Noei, and Lyons observed that installation, usage, code examples, and images were associated with more stars in their sample of 14,901 Java repositories. The study measured an association within that sample. [GitHub README guidance](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes) · [Liu, Noei, and Lyons](https://enoei.github.io/papers/liu2022readme.pdf)
