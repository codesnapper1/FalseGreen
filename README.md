<h1 align="center">FalseGreen</h1>

<p align="center"><b>The flag is on. Can the people who received it actually use the feature?</b></p>

<p align="center">
  <a href="https://github.com/codesnapper1/FalseGreen/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/codesnapper1/FalseGreen/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Toggle Wars Track 01 and Track 02" src="https://img.shields.io/badge/Toggle%20Wars-Track%2001%20%C2%B7%20Track%2002-6E56CF">
  <img alt="Gate eval 8/8" src="https://img.shields.io/badge/gate%20eval-8%2F8-2EA043">
  <img alt="License MIT" src="https://img.shields.io/badge/license-MIT-blue">
</p>

<p align="center">
  <a href="video/would-you-ship-v3.mp4"><b>▶ 40-second demo</b></a> ·
  <a href="video/demo.mp4">Full walkthrough</a> ·
  <a href="#run-it-in-60-seconds">Run it (no credentials)</a> ·
  <a href="docs/track-01-test-something-real.md">Track 01 evidence</a> ·
  <a href="#track-02-evidence">Track 02 evidence</a>
</p>

An A/B test can look healthy overall while one group of customers can no longer finish a task. FalseGreen is a release workbench for Flagsmith that **reproduces the failure, lets a human approve one scoped flag change, verifies the fix on the same accounts, and keeps the full rollout on hold until the experiment data can be trusted.**

1. **Reproduce.** Compare the variant Flagsmith assigned to each test account with what the application served and whether the order succeeded.
2. **Review.** A coding agent reads the findings and the proposed change over MCP. A human approves the exact change, which the workbench applies through the Flagsmith CLI.
3. **Verify.** FalseGreen retries the same accounts, saves a before-and-after receipt, and a deterministic gate decides whether the evidence supports a wider rollout. **A fix can work for the affected users while the release stays on hold.**

| Toggle Wars track | What FalseGreen brings | Evidence |
|---|---|---|
| **01 · Test Something Real** | A real Flagsmith experiment (multivariate flag, `checkout_completed` metric, 50/50 split) with exposure and conversion tied to stable identities, then the checks that decide whether the result can be believed: sample-ratio mismatch, per-cohort allocation, hidden-cohort harm, an error guardrail and the credible interval. | [Track 01 evidence](docs/track-01-test-something-real.md) |
| **02 · AI Agents and Feature Flags** | Flagsmith **CLI** write, **Management API** reads and **SDK** evaluations, a read-only **MCP** server for coding agents, explicit human approval, and a measured operator benchmark. | [Track 02 evidence](#track-02-evidence) |

**Gate evaluation · 8/8 seeded cases matched their expected verdicts.** Reproduce with `npm run eval:gate`. [Scenarios](scripts/eval-gate.ts)

## The demo: a checkout rollout

Acme is testing **Express**, a one-click alternative to its Standard checkout. **Enterprise** and **Pro** are two customer plans. Enterprise orders require a tax ID and purchase order. Express drops those fields, so the Enterprise test order fails. Pro can still buy. The workbench proposes sending Enterprise back to Standard while keeping Pro on Express.

![FalseGreen sandbox receipt showing Enterprise recovered, Pro unaffected, and full rollout blocked](docs/verification-checklist.jpg)

*The screenshot shows the seeded sandbox. The table shows what happened when an operator approved that change in a real Flagsmith Development environment using synthetic traffic.*

| Connected Development run | Before approval | After approval |
|---|---|---|
| Enterprise test account | Express rejected the order (422) | **Standard accepted it (200)** |
| Pro test account | Express accepted the order (200) | **Express still accepted it (200)** |
| `checkout_enterprise_containment` | Off | **On**, confirmed in Flagsmith |
| Can everyone receive Express? | Hold | **Hold**. The configured split was still 50/50, but Flagsmith recorded 73 Express exposures and 172 Control. |

**Why the numbers disagree.** Of 178 test identities assigned to Express, the replay deliberately skipped sending 105 exposure events. It queued the remaining 73, the number Flagsmith recorded. The operator can keep the checkout fix while investigating the missing data. Two successful test orders establish what those accounts received. [Connected trial record](docs/timing-trial.md)

## How it fits together

```mermaid
flowchart LR
    subgraph FS[Flagsmith]
        EXP[Experiment results<br/>Management API]
        SDK[Flag evaluation<br/>SDK]
        CLI[Flag write<br/>CLI]
    end
    subgraph FG[FalseGreen workbench]
        AUD[Audit<br/>assigned vs served vs outcome]
        GATE[Rollout gate<br/>SRM · cohorts · guardrail · interval]
        APP[Approval handler<br/>operator token · baseline recheck]
        REC[Verified receipt]
    end
    APP2[Checkout dry-run<br/>your application]
    AGENT[Coding agent<br/>read-only MCP]
    HUMAN((Operator))

    EXP --> AUD
    SDK --> AUD
    APP2 --> AUD
    AUD --> GATE
    AGENT -. audit · gate · explain · receipt .-> GATE
    GATE --> HUMAN
    HUMAN -- approves exact change --> APP
    APP --> CLI
    CLI --> SDK
    SDK --> REC
    APP2 --> REC
    REC --> GATE
```

The agent can only read. Writes need the operator token, a current proposal and an unchanged baseline.

## Run it in 60 seconds

Use Node.js 22.13 or newer. From a fresh clone the sandbox needs no credentials.

```sh
npm ci
npm run dev
```

Open the [local workbench](http://localhost:3000/workbench).

1. Click **Run audit**. Compare the two plans and inspect the missing billing fields on the Enterprise request.
2. Choose **Review proposed change → Approve containment**. Check the receipt for the flag value and each account's checkout before and after approval.
3. Open **Decision evidence** to see why full rollout is held. **Review undo** restores the failing checkout so you can run the incident again.

To try a failed verification, select the sandbox scenario **application readback unavailable** during approval. Use **Recheck flag and checkout** to finish verification without a second flag write.

To check everything the CI checks: `npm run verify` (type-check, statistics tests against `scipy` reference values, gate evaluation, production build).

## How Flagsmith is used

| During the incident | What runs |
|---|---|
| Read the experiment | The **Management API** supplies the configured allocation and **experiment results** for the `checkout_completed` metric. FalseGreen checks recorded exposures, conversions and the available statistical evidence. [Integration](src/lib/flagsmith/integration.ts) |
| Reproduce the failure | The **SDK** evaluates the flags for the Enterprise and Pro identities. A checkout dry-run shows which version each account was actually served and whether its order passed validation. [Checkout evaluation](src/lib/checkoutExecution.ts) |
| Apply the approved fix | The workbench checks the operator token and rechecks the baseline. The **Flagsmith CLI** then writes the scoped containment flag. [Approval handler](src/lib/approveChangeRoute.ts) · [Change workflow](src/lib/changeApproval.ts) |
| Verify the effect | FalseGreen reads back the flag and allocation, retries both checkouts, and saves the results in a receipt. A deterministic gate evaluates checkout and experiment evidence before allowing a wider rollout. [Receipt and verification](src/lib/changeApproval.ts) · [Gate rules](src/lib/auditBuilder.ts) |

## Read-only MCP for coding agents

Ask your coding agent **“Which checkout broke, what needs my approval, and can we ship after the fix?”** It can answer from four read-only tools on FalseGreen's Model Context Protocol (MCP) server. The workbench generates the proposal. Only an operator with the connected approval token can authorize a write. [MCP implementation](scripts/mcp.ts) · [Access-control tests](scripts/workbench.test.ts)

```text
Engineer → Workbench   Run audit on the two checkout identities.
Engineer → Agent       Which account is affected?
Agent    → audit()     Read the checkout results and scoped proposal.
Agent    → gate()      Read the rollout verdict: BLOCK.
Agent    → explain()   Retrieve the reasons recorded by the gate.
Agent    → Engineer    Enterprise needs Standard checkout. Review the containment flag.
Engineer → Workbench   Approve the proposed change in Development.
Agent    → receipt()   Read the verified flag and the two checkout results.
Agent    → gate()      Read the rollout verdict after containment.
Agent    → Engineer    Both test orders pass. Missing Express exposures still block rollout.
```

For stdio, set the client's working directory to the repo root and launch `node --import tsx scripts/mcp.ts`. By default the server reads an independent sandbox baseline with an empty receipt. To follow a connected run, give the MCP process `FALSEGREEN_MCP_WORKBENCH_URL` and `FALSEGREEN_MCP_REVIEWER_PASSWORD`. Run the audit in that workbench first. Keep its operator token and Flagsmith write credentials outside the agent's environment and file access.

## Developer benchmark

**Alert to published flag change took 15.8 seconds with FalseGreen and 76.6 seconds manually** in the pair with publication timestamps. One operator used the same Development snapshot, test accounts and preconfigured tools. Full-task timing ran from alert through verifying both accounts and recording the final hold decision.

| Full task, in trial order | Manual Flagsmith | FalseGreen | Result |
|---|---:|---:|---|
| Pair 1 · manual first | 30.389 s | 47.139 s | FalseGreen took 16.750 s longer |
| Pair 2 · FalseGreen first | 79.127 s | 28.804 s | FalseGreen took 50.323 s less |

Both methods verified both checkouts. Manually, the operator switched between Flagsmith and terminal probes. FalseGreen ran the checks and saved the receipt automatically. Pair 2 included a readback retry. The timings do not isolate time spent navigating the dashboard or establish a repeatable speedup. [Trial records and reproduction steps](docs/timing-trial.md)

## Track 02 evidence

FalseGreen's job in **AI Agents and Feature Flags** is to take a developer from a suspected flag regression to a verified fix and a release decision they can explain. [Official brief and scorecard](https://www.wemakedevs.org/hackathons/flagsmith)

| What a judge can check | Evidence |
|---|---|
| Flagsmith does real work | SDK identity evaluations, a CLI write and Management API experiment reads. [Flagsmith integration](src/lib/flagsmith/integration.ts) |
| AI agent integration and human approval | An external agent inspects the proposal and reads the receipt. Tests exercise rejected MCP approval requests and verify that reviewer-only requests never reach the provider write. [MCP server](scripts/mcp.ts) · [Authorization tests](scripts/workbench.test.ts) |
| Developer time saved | Alert to published flag change: 15.8 s assisted vs 76.6 s manual in the instrumented pair. Full-task timing was mixed and is reported as such. [Benchmark](#developer-benchmark) |
| Clear output | Both outcomes on one screen: Enterprise can buy again while wider rollout stays blocked. [Verification screen](docs/verification-checklist.jpg) |
| Demo video | The failed checkout, the operator's intervention and the evidence behind the hold. [40 s](video/would-you-ship-v3.mp4) · [Full](video/demo.mp4) |

## What is real and what is synthetic

| Real | Synthetic or scoped |
|---|---|
| Flagsmith Development environment: experiment, flags, metric, split | Visitor traffic, generated by a seeded replay and labelled synthetic everywhere |
| SDK evaluations, Management API reads, CLI write with readback | The bundled Acme checkout and its billing details |
| Statistics engine, checked against `scipy` reference values | The 105 skipped exposure events, introduced on purpose so the gate has something to catch |
| Operator timing trials, with order and setup disclosed | One operator and two pairs, so the timing is directional, not a proven speedup |

**Known limits.** The checkout policy covers the Enterprise and Pro scenario. Connected mode is a single-host deployment with local SQLite state. The exposure trace reconciles a synthetic replay; diagnosing a production exposure loss would need records by identity at every handoff.

## Connect Flagsmith

The connected demo reads and writes a real Flagsmith Development environment. Traffic, billing details and the bundled Acme checkout are synthetic. Use a dedicated environment, a connected experimentation warehouse and two stable test identities. The setup guide covers the experiment, operator credentials, replay, reconciliation and preflight. [Connected setup guide](docs/flagsmith-setup.md)

## Integrate your checkout

The current implementation ships with a checkout policy for Enterprise and Pro. To use it with a compatible checkout, supply a dry-run validator that exercises your application's normal checkout rules and a reconciled cohort data source. CI can read the same gate with `npm run rollout:check`.

The same release question applies to a signup redesign: can both a first-time visitor and an invited teammate finish registration after the flag changes? Supporting that workflow would require signup-specific test accounts, a validator and a policy defining what counts as recovery. [Checkout contract](docs/flagsmith-setup.md#integrate-your-own-checkout) · [CI and deployment](docs/flagsmith-setup.md#run-in-ci-or-deploy)

## Repository map

| Path | What it holds |
|---|---|
| `src/lib/auditBuilder.ts`, `src/lib/stats/` | The rollout gate and the statistics engine |
| `src/lib/changeApproval.ts`, `src/lib/approveChangeRoute.ts` | Approval, CLI write, readback and receipts |
| `src/lib/flagsmith/integration.ts` | Management API, SDK and CLI integration |
| `scripts/mcp.ts` | Read-only MCP server |
| `scripts/eval-gate.ts`, `scripts/verify-stats.ts`, `scripts/workbench.test.ts` | Gate evaluation and tests |
| `scripts/replay-traffic.ts`, `scripts/time-trial.ts` | Synthetic replay and operator timing trial |
| `docs/` | [Track 01](docs/track-01-test-something-real.md), [setup](docs/flagsmith-setup.md), [timing trial](docs/timing-trial.md), [demo script](docs/demo-script.md), [research](docs/research) |
| `video/` | Remotion sources and the submitted demo films |

Released under the [MIT License](LICENSE).
