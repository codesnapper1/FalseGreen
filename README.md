# FalseGreen

**Would you ship a faster checkout if your Enterprise customer couldn't place an order?**

1. Express is the new one-click checkout. In our test, it dropped the tax ID and purchase order that the Enterprise plan requires. The Pro plan could still check out.
2. A release engineer runs one audit. Their coding agent can read which checkout failed and show the workbench's proposed Flagsmith change.
3. The engineer approves one containment flag. FalseGreen uses the Flagsmith CLI to enable it in Development.
4. FalseGreen retries the same two accounts. Enterprise succeeds on Standard checkout. Pro still succeeds on Express.
5. **Full rollout stays blocked.** The checkouts recovered, but missing experiment events make the apparent improvement unreliable.

[Watch the 40-second demo](video/would-you-ship-v3.mp4) · [Watch the full walkthrough](video/demo.mp4) · [Run the sandbox](#run-the-demo)

**Gate evaluation · 8/8 seeded cases matched their expected verdicts.** Reproduce with `npm run eval:gate`. [Scenarios](scripts/eval-gate.ts)

![FalseGreen sandbox receipt showing Enterprise recovered, Pro unaffected, and full rollout blocked](docs/verification-checklist.jpg)

*This screenshot is from the sandbox. The receipt below describes a separate run against Flagsmith Development with synthetic traffic.*

## What the operator verified

| Connected Development run | Before approval | After approval |
|---|---|---|
| Enterprise test account | Express rejected the order (422) | **Standard accepted it (200)** |
| Pro test account | Express accepted the order (200) | **Express still accepted it (200)** |
| `checkout_enterprise_containment` | Off | **On**, confirmed in Flagsmith |
| Can everyone receive Express? | Hold | **Hold**. The configured split was still 50/50, but Flagsmith recorded 73 Express exposures and 172 Control. |

**Why the numbers disagree.** Of 178 test identities assigned to Express, the replay deliberately skipped sending 105 exposure events. It queued the remaining 73, the number Flagsmith recorded. The operator can keep the checkout fix while investigating the missing data. Two successful test orders establish what those accounts received. [Connected trial record](docs/timing-trial.md)

## Run the demo

Use Node.js 22.13 or newer. From a fresh clone, the sandbox runs without credentials.

```sh
npm ci
npm run dev
```

Open the [local workbench](http://localhost:3000/workbench).

1. Click **Run audit**. Compare the two plans and inspect the missing billing fields on the Enterprise request.
2. Choose **Review proposed change → Approve containment**. Check the receipt for the flag value and each account's checkout before and after approval.
3. Open **Decision evidence** to see why full rollout is held. **Review undo** lets you restore the failing checkout and run the incident again.

To try a failed verification, select the sandbox scenario **application readback unavailable** during approval. Use **Recheck flag and checkout** to finish verification without issuing a second flag write.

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

## Track 02 judging evidence

FalseGreen's job in **AI Agents and Feature Flags** is to take a developer from a suspected flag regression to a verified fix and a release decision they can explain. [Official Toggle Wars brief and scorecard](https://www.wemakedevs.org/hackathons/flagsmith)

| What a judge can check | Evidence |
|---|---|
| Flagsmith does real work | Inspect the SDK identity evaluations, CLI write and Management API experiment reads. [Flagsmith integration](src/lib/flagsmith/integration.ts) |
| AI agent integration and human approval | The external agent can inspect the proposal and read the receipt. The tests exercise rejected MCP approval requests and verify that reviewer-only requests never reach the provider write. [MCP server](scripts/mcp.ts) · [Authorization tests](scripts/workbench.test.ts) |
| Impact and time saved | Compare alert-to-publication with time through the final decision in both operator trials. [Benchmark](#developer-benchmark) |
| Creativity and clear output | Read the two outcomes on one screen. Enterprise can buy again while wider rollout stays blocked. [Verification screen](docs/verification-checklist.jpg) |
| Demo video | See the failed checkout, the operator's intervention and the evidence behind the hold. [Full walkthrough](video/demo.mp4) |

## Connect Flagsmith

The connected demo reads and writes a real Flagsmith Development environment. Traffic, billing details and the bundled Acme checkout are synthetic. Use a dedicated environment, a connected experimentation warehouse and two stable test identities. The setup guide covers the experiment, operator credentials, replay, reconciliation and preflight. [Connected setup guide](docs/flagsmith-setup.md)

## Integrate your checkout

To evaluate your application for release, supply a dry-run validator that executes its normal checkout rules and a reconciled cohort data source. The current policy covers Enterprise and Pro. The bundled Acme validator can demonstrate containment, but a connected release requires application evidence from your own validator. CI can read the same gate with `npm run rollout:check`. [Checkout contract](docs/flagsmith-setup.md#integrate-your-own-checkout) · [CI and deployment](docs/flagsmith-setup.md#run-in-ci-or-deploy)
