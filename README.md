# FalseGreen

**FalseGreen verifies what a Flagsmith change actually does to each tested customer path.**

[Toggle Wars · Track 02 · AI Agents and Feature Flags](https://www.wemakedevs.org/hackathons/flagsmith)

## TL;DR

- One audit reproduces the Enterprise checkout failure and checks that Pro still works.
- FalseGreen proposes a single containment flag change for a human operator to approve.
- After the write, FalseGreen reads back the flag, allocation, and both checkout paths.
- In the connected demo, Enterprise went from HTTP 422 to 200 and Pro stayed at 200.
- The deterministic gate still held rollout because the recorded exposure split failed the allocation check.

**Demo video** · [Would You Ship It?](video/would-you-ship-v3.mp4) · [Full walkthrough](video/demo.mp4)

**Deterministic gate eval · 8/8 correct.** Run `npm run eval:gate` to reproduce one `PASS`, five `BLOCK`, and two `UNKNOWN` verdicts on seeded sandbox scenarios. A sandbox `PASS` cannot clear a connected rollout. [Scenario code](scripts/eval-gate.ts)

[Run the demo](#run-the-demo) · [Flagsmith integration](#how-flagsmith-is-used) · [Developer benchmark](#developer-benchmark) · [Connect Flagsmith](#connect-flagsmith)

![FalseGreen sandbox checklist showing verified containment and a held rollout](docs/verification-checklist.jpg)

*Sandbox screenshot using seeded experiment evidence. The connected run below used real Flagsmith calls and synthetic test identities.*

## The incident

Express checkout looked promising in the aggregate. It was also dropping the VAT ID and purchase order required by Enterprise. An operator approved `checkout_enterprise_containment` in a dedicated Flagsmith Development environment. FalseGreen then checked the flag, the original allocation, and the same two synthetic identities.

| Evidence from the connected run | Before approval | After approval |
|---|---|---|
| Enterprise checkout | Express rejected · HTTP 422 | **Standard accepted · HTTP 200** |
| Pro checkout | Express accepted · HTTP 200 | Express accepted · HTTP 200 |
| Containment flag | Off | On, verified in Flagsmith |
| Full rollout | Held | **Held** |

**Why rollout stayed held.** The replay assigned 178 identities to Express, deliberately omitted 105 exposure events before sending, and queued 73. The Flagsmith metric recorded 73 Express and 172 Control exposures against a 50/50 plan. Containment repaired the tested checkout. The recorded sample still fails the allocation check. [Connected walkthrough and judge Q&A](docs/demo-script.md)

## How Flagsmith is used

| Surface | What FalseGreen does |
|---|---|
| **Management API** | Reads the experiment configuration and allocation. [Integration](src/lib/flagsmith/integration.ts) |
| **Experiment results** | Reads recorded exposures, conversions, and native sample-ratio and lift evidence when available. The deterministic gate uses these signals with cohort and checkout checks. [Audit rules](src/lib/auditBuilder.ts) |
| **SDK evaluation** | Resolves flag values for the same Enterprise and Pro test identities before and after containment. The report tracks assignment and the checkout path actually served. [Checkout evaluation](src/lib/checkoutExecution.ts) |
| **CLI writes** | Updates `checkout_enterprise_containment` in the configured project and environment after operator authorization and a baseline check. FalseGreen then verifies the flag and application outcomes. [Approval path](src/lib/approveChangeRoute.ts) · [CLI integration](src/lib/flagsmith/integration.ts) |

## Track 02 judging evidence

| Criterion | Where to verify it |
|---|---|
| **Use of Flagsmith** | The [integration](src/lib/flagsmith/integration.ts) implements the CLI write, Management API reads, experiment results, and identity evaluation. |
| **AI agent integration** | A coding agent uses [read-only MCP tools](#read-only-mcp-for-coding-agents) to inspect checkout evidence, explain the rollout hold, and read the verification receipt. A human approves flag changes, and FalseGreen's deterministic gate decides whether the rollout can proceed. [MCP server](scripts/mcp.ts) |
| **Impact and developer time** | See the Enterprise 422→200 and Pro 200→200 results. The [benchmark](docs/timing-trial.md) records both timed pairs and the flag publication split. |
| **Creativity** | A verified containment change can coexist with a blocked rollout. The [verification screen](docs/verification-checklist.jpg) and [gate rules](src/lib/auditBuilder.ts) show the two outcomes. |
| **Human approval** | The [approval handler](src/lib/approveChangeRoute.ts) checks the operator token in connected mode before applying the current proposal. |
| **Clear output and video** | The [verification screen](docs/verification-checklist.jpg) shows the checkout results and remaining blocker. The [two-minute script](docs/demo-script.md) follows the same workflow. |

## Run the demo

From the repo root, use **Node.js 22.13+** and npm.

```sh
npm ci
npm run dev
```

Open [the local workbench](http://localhost:3000/workbench). A fresh checkout starts in sandbox mode and needs no Flagsmith credentials. If the repo already has a connected `.env.local`, set `FALSEGREEN_MODE=sandbox` before starting the app.

| In the workbench | What to look for |
|---|---|
| **Run audit** | Enterprise Express returns 422. Pro Express returns 200. |
| **Review proposed change → Approve containment** | The proposal shows one flag change. The receipt shows Enterprise switching to Standard and Pro staying on Express. |
| **Decision evidence** | Checkout verification passes while the exposure allocation keeps the rollout blocked. |

Use **Review undo** to restore the failing checkout, or **Reset demo** to clear the current browser session. **Inspector** shows the request evidence and **Activity → Copy audit summary** captures the decision. To rehearse a missing readback, select **Demo scenario: application readback unavailable** during sandbox approval, then use **Recheck flag and checkout**.

## Developer benchmark

**Alert to flag publication took 15.8 seconds with FalseGreen and 76.6 seconds manually** in the instrumented pair. The timer started at the same incident alert and ended this interval when Flagsmith published the flag version. The manual run timed experiment review, baseline checks, and flag review together.

FalseGreen automatically checked both checkout paths and saved a receipt showing the approved change and readbacks. The manual operator verified both paths using separate dry-run commands. FalseGreen took longer after publication in the instrumented pair, which included a readback recheck.

| Full task, through the operator's hold decision | Manual Flagsmith | FalseGreen | Observed difference |
|---|---:|---:|---|
| FalseGreen first · instrumented | 79.127 s | **28.804 s** | **50.323 s faster** |
| Manual first | 30.389 s | 47.139 s | 16.750 s slower |

One operator ran both pairs in opposite orders with the same snapshot, synthetic identities, and preconfigured tools. The full-task results were mixed. [Saved timings and methodology](docs/timing-trial.md)

**Run the comparison.** Start the connected demo with containment off and a fresh reconciled snapshot. Keep the same snapshot and identities for both runs. Run `npm run trial:time` and follow the prompts. For manual checkout probes, run `npm run trial:time -- --manual-check` in a second terminal. The timer defaults to port 3001. Set `FALSEGREEN_TRIAL_URL=http://127.0.0.1:3000` when running the standard dev server. Completed pairs are saved under `.falsegreen/trials/`.

## How it works

```mermaid
flowchart LR
    API["Flagsmith Management API"] --> Audit["Audit and reproduce"]
    SDK["SDK and checkout dry-run"] --> Audit
    Audit --> Review["Human approves exact proposal"]
    Review --> CLI["Flagsmith CLI writes one flag"]
    CLI --> Verify["Read back flag, allocation and both checkouts"]
    Verify --> Receipt["Save receipt"]
    Verify --> Gate["Evaluate rollout gate"]
```

| Stage | Implementation |
|---|---|
| **Audit** | Reads planned allocation and occurrence results from Flagsmith. Evaluates stable test identities with the SDK and checks the served checkout through the application's dry-run. [Audit and decision](src/lib/auditBuilder.ts) |
| **Approve** | The operator token authorizes the current proposal. FalseGreen checks the flag and checkout baseline again, records approval intent, and serializes the CLI write. [Approval and verification](src/lib/changeApproval.ts) |
| **Verify** | Reads back the flag, allocation, and checkout outcomes. The durable receipt retains the baseline, after state, and server timings. A recheck can complete verification without a second flag write. [Workflow timing](src/lib/workflow.ts) · [SQLite state](src/lib/liveState.ts) |
| **Gate** | Evaluates experiment integrity, cohort harm, statistical evidence, and application readback independently of the containment outcome. [Gate endpoint](src/app/api/gate/route.ts) |

The current incident policy covers Enterprise and Pro checkout. The replay trace verifies aggregate counts from this synthetic run. A production exposure investigation would require records by identity at the assignment, queue, and recording stages.

### Read-only MCP for coding agents

Configure your MCP client to launch `node --import tsx scripts/mcp.ts` from the repository root over stdio. The server provides `audit`, `gate`, `receipt`, and `explain`. Without connected settings, the tools show an independent sandbox baseline. The sandbox has no shared browser receipt.

For connected evidence, pass `FALSEGREEN_MCP_WORKBENCH_URL` and `FALSEGREEN_MCP_REVIEWER_PASSWORD` to the MCP subprocess. Use the connected workbench URL and its existing reviewer password. The subprocess reads the workbench over GET, reusing its audit and gate functions. Connected checkout results and receipts come from the workbench, so run the audit there to refresh the checkout checks. The MCP server does not load `.env.local`. Keep operator and Flagsmith write credentials out of the agent's environment and file access.

The tools take no arguments. The coding agent can summarize the recorded checks. The verdict comes from FalseGreen's deterministic rules.

```text
Human → agent: Check whether Express checkout can ship.
Agent → audit(): Read experiment and checkout evidence.
Agent → gate(): Read the deterministic rollout verdict.
Agent → explain(): Get the evidence behind the hold.
Agent → human: Enterprise Express fails. Review containment in FalseGreen.
Human → workbench: Review the exact flag proposal and approve with the operator token.
Human → workbench: Recheck if the initial verification is incomplete.
Agent → receipt(): Read the verified flag and both checkout outcomes.
Agent → gate(): Check whether the release is still held.
Agent → human: Enterprise recovered, Pro still passes, and the recorded mismatch holds rollout.
```

## Connect Flagsmith

Use a dedicated test environment, a connected experimentation warehouse, and a new experiment without recorded traffic. [Flagsmith experiment setup](https://docs.flagsmith.com/experimentation/set-up-with-a-coding-agent) · [Warehouse setup](https://docs.flagsmith.com/experimentation/connect-a-warehouse)

### 1. Create the experiment and flags

| Resource | Configuration |
|---|---|
| `checkout_flow_v2` | Multivariate flag with base value `control` and keyed variant `express_v2`. Configure the experiment at 50/50. |
| `checkout_completed` | Occurrence metric and event with the same name. Attach it to the experiment and start the experiment. |
| `legacy_vat_invoicing` | On and visible to the SDK. |
| `checkout_enterprise_containment` | Off at baseline and visible to the SDK. |

Choose stable Enterprise and Pro probe identities that both receive `express_v2` with containment off. If the defaults receive Control, set `FLAGSMITH_ENTERPRISE_PROBE_ID` and `FLAGSMITH_PRO_PROBE_ID` to identities that receive Express.

### 2. Configure the workbench

Copy [`.env.example`](.env.example) to `.env.local`. Install [Flagsmith CLI v2](https://flagsmith.github.io/flagsmith-cli/) and put `flagsmith` on the server's `PATH`.

```dotenv
FALSEGREEN_MODE=flagsmith
FALSEGREEN_ENVIRONMENT_LABEL=FalseGreen Development
FLAGSMITH_PROJECT_ID=
FLAGSMITH_ENV_KEY=
FLAGSMITH_EXPERIMENT_ID=
FLAGSMITH_API_KEY=
FALSEGREEN_REVIEWER_PASSWORD=
FALSEGREEN_OPERATOR_TOKEN=
FALSEGREEN_ENABLE_ACME_ADAPTER=true
FALSEGREEN_CHECKOUT_PROBE_URL=http://127.0.0.1:3000/api/demo-readback
FALSEGREEN_CHECKOUT_PROBE_TOKEN=
FALSEGREEN_COHORT_FILE=.falsegreen/cohorts.json
```

Enter the project ID, environment SDK key, experiment ID, and organization API key from Flagsmith. Generate separate secrets for the reviewer password, operator token, and application probe token. Use an ASCII reviewer password. Sign in to the workbench as `reviewer`. Enter the operator token in the approval form when confirming a proposal.

Set `FLAGSMITH_CHECKOUT_METRIC_ID` if you need to select the metric by ID. For self-hosting, the bundled [Compose file](docker-compose.yml) starts Flagsmith and Postgres on loopback. Set the Management, SDK, events, and dashboard URLs in `.env.local`. [Flagsmith self-hosting guide](https://docs.flagsmith.com/experimentation/self-hosting)

### 3. Generate and reconcile the replay

Start `npm run dev` and keep it running. In another terminal, generate the replay once.

```sh
npm run traffic:replay -- --simulate-exposure-loss
```

Wait for events to arrive, then refresh the experiment results in Flagsmith. Reconcile the replay against the returned counts and run the preflight checks.

```sh
npm run traffic:replay -- --reconcile
npm run flagsmith:setup
```

The setup check validates snapshot freshness, CLI access, containment off, stable Express assignments, both baseline readbacks, and matching cohort counts. The trace reads `.falsegreen/replay.json` by default. Set `FALSEGREEN_REPLAY_FILE` to use a different path. When the snapshot expires, refresh and reconcile the existing replay.

### 4. Run and verify the connected demo

Open [the workbench](http://localhost:3000/workbench) and follow this verification sequence.

1. Run the audit and confirm the connected environment name, Enterprise HTTP 422, Pro HTTP 200, and the exposure trace.
2. Review the proposal and approve `checkout_enterprise_containment` for the configured environment. Check that the flag is on in the Flagsmith dashboard.
3. Verify Enterprise is served Standard, Pro stays on Express, and both return HTTP 200. Open **Decision evidence** for the remaining rollout blockers.

The bundled Acme adapter uses real SDK evaluations and synthetic billing details. Its readbacks support the demo. The connected gate requires a real application validator for release clearance.

## Integrate your checkout

Set `FALSEGREEN_CHECKOUT_PROBE_URL` to your HTTPS or loopback HTTP dry-run endpoint. Set `FALSEGREEN_CHECKOUT_PROBE_TOKEN` if it uses bearer authentication. FalseGreen sends a GET with the configured synthetic `identity` and `plan=enterprise` or `plan=pro`.

Evaluate the flags and run the application's normal request validation without creating an order, charging payment, or emitting experiment events. Return HTTP 200 with a JSON envelope that carries the checkout status. This response represents the failing Enterprise baseline.

```json
{
  "dryRun": true,
  "assignedVariant": "express_v2",
  "checkoutVariant": "express_v2",
  "sentVatDetails": false,
  "checkoutStatus": 422,
  "error": "MISSING_VAT_PO"
}
```

FalseGreen checks the assigned and served variants against its own SDK read. A missing or invalid response leaves application verification incomplete. The current incident policy is built around Enterprise and Pro checkout.

### Cohort evidence

Configure one source. Set `FALSEGREEN_COHORT_URL` with an optional `FALSEGREEN_COHORT_TOKEN`, or set `FALSEGREEN_COHORT_FILE` to a trusted JSON snapshot. The endpoint receives `experimentId` and `asOf` as query parameters. Both source types return a JSON object with those fields and a `cohorts` array.

Include one row for each plan, `starter`, `pro`, and `enterprise`. Each row contains `cohort`, `controlExposures`, `controlConversions`, `variantExposures`, `variantConversions`, and `variantErrors`. Count distinct identities in the same results window and keep Express conversion and error outcomes mutually exclusive. FalseGreen reconciles the exposure and conversion totals against Flagsmith.

## Deploy and run in CI

From the repository root, install dependencies and verify the build.

```sh
npm ci
npm run lint
npm test
npm run build
npm start
```

Run the connected Node server behind HTTPS. Use a persistent local disk for `FALSEGREEN_STATE_DB` (default `.falsegreen/workbench.sqlite`), restrict it to the service account, and back it up with SQLite tooling. The supported deployment model is a single host with local storage. A public walkthrough can run in sandbox mode.

| Route | Purpose |
|---|---|
| `/workbench` | Audit, approval, and verification. |
| `/demo-checkout` | Bundled customer checkout. |
| `/api/status` | Experiment connectivity, snapshot timestamp, and freshness. |
| `/api/gate` | `200` for connected pass, `409` for blocked rollout, `503` for unavailable evidence or an in-progress check. |

For CI, set `FALSEGREEN_WORKBENCH_URL` and `FALSEGREEN_REVIEWER_PASSWORD` in the job environment and run `npm run rollout:check`. It exercises both checkout probes and reads the gate without applying a flag change. Passing requires fresh and consistent experiment evidence, passing cohort and application checks, and a Flagsmith credible interval wholly above zero. Results older than one hour are stale.

### Troubleshooting

| Symptom | Check |
|---|---|
| Connected workbench prompts for sign-in | Use `reviewer` and `FALSEGREEN_REVIEWER_PASSWORD`. |
| Setup reports an unexpected checkout baseline | Confirm containment is off and both configured synthetic identities are assigned Express. |
| Exposure trace is unavailable | Confirm the replay manifest and reconciled cohort file are configured. Refresh the experiment result and reconcile the existing replay against the new timestamp. |
| Change was acknowledged and readback is incomplete | Use **Recheck flag and checkout**. Check the app's dry-run URL and token if the result remains unavailable. |
| Checkout recovered and rollout is held | Open **Decision evidence** for the outstanding experiment, cohort, or application blocker. |
