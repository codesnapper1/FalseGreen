# FalseGreen · Two-minute Toggle Wars demo

## Submission pitch

FalseGreen helps release engineers recover a broken checkout while keeping an unreliable Flagsmith experiment on hold. A coding agent reads the evidence over MCP, a human approves one scoped flag change, and FalseGreen verifies the same two checkout identities again. The team gets a receipt showing which path recovered and why the deterministic rollout gate is still held.

## Recording setup

- Open the **Flagsmith Development** dashboard, the connected [workbench](http://127.0.0.1:3001/workbench), and a coding agent with [FalseGreen MCP configured](../README.md#read-only-mcp-for-coding-agents). Give the MCP process reviewer access only. Keep credentials and terminal setup out of the capture.
- Refresh the experiment results in Flagsmith and run `npm run traffic:replay -- --reconcile` against the existing synthetic manifest. If containment is already on, use **Review undo** in the dedicated test environment and verify that it is off before filming.
- Run **Run audit** once on the workbench before the agent calls its tools. The MCP `audit` tool reads that checkout evidence. Rehearse the Enterprise 422 and Pro 200 baseline, and keep the live flag tab ready to show off and on.
- Keep a fresh sandbox on a separate port as a fallback. Label its data as seeded. If connected readback is incomplete after the real write, click **Recheck flag and checkout** and wait for verification. If the outage persists, use the sandbox for the workflow demonstration and label any connected evidence by its recording. Use the actual counts shown in the live run.

## Two-minute script

| Time | Show | Say |
|---|---|---|
| **0:00–0:10** | **Decision evidence** beside Enterprise Express 422 and Pro Express 200. | “Express checkout looked good in the aggregate. Enterprise customers would get a 422. Would you ship?” |
| **0:10–0:35** | Ask the coding agent to check Express rollout. Show calls to `audit`, `gate`, and `explain` and the returned `BLOCK`. Highlight **178 assigned → 73 queued → 73 recorded**. | “The agent reads FalseGreen over MCP. In this synthetic replay, we deliberately skipped 105 Express exposures before sending. Flagsmith recorded 73 Express exposures. FalseGreen’s rules hold rollout because the sample fails the 50/50 allocation check.” |
| **0:35–0:58** | Show containment off in Flagsmith. Switch to **Review proposed change**. Point at the environment, flag, and off-to-on change. Enter the operator token off-screen and click **Approve containment**. | “The proposed change is one containment flag in Development. I review it and approve it as the operator. The Flagsmith CLI applies the change. The experiment stays assigned as before.” |
| **0:58–1:33** | Refresh the flag state in Flagsmith to show on. Show the before-and-after readbacks. If needed, click **Recheck flag and checkout**. Then show the agent call `receipt` and `gate`. | “Flagsmith confirms the flag is on. The same Enterprise identity stays assigned to Express and now completes on Standard. Pro stays on Express and returns 200. The agent reads the verified receipt. Rollout is still held because the recorded allocation is still skewed.” |
| **1:33–1:52** | Show the benchmark. Lead with alert to flag publication, then keep both full-task pairs visible. | “In the instrumented pair, the flag was published in 15.8 seconds with FalseGreen versus 76.6 manually. One operator ran both pairs, and full-task timing was mixed.” |
| **1:52–2:00** | End on the verified receipt and the hold decision. | “The team can show exactly what recovered and what still blocks the release.” |

**Prompt for the coding agent**

> Use FalseGreen's `audit`, `gate`, and `explain` tools. Tell me which checkout failed, what the rollout verdict is, and what needs an operator's review. After I approve, read `receipt` and `gate` and report what changed.

## Judge Q&A

1. **Where is the AI or agent?** An external coding agent calls our four read-only MCP tools and can summarize the findings. The workbench generates the proposal from checkout evidence. A human approves the write. FalseGreen's rollout verdict comes from deterministic rules.
2. **Why use this when Flagsmith already has a dashboard?** The dashboard shows the flag and experiment data. FalseGreen connects those records to the application behavior for the same identities, rechecks the approved change, and creates a single receipt.
3. **What is simulated and what is real?** The connected demo uses real Flagsmith Management API reads, SDK evaluations, and a CLI write to Development. The traffic, test identities, and Acme checkout are synthetic. The sandbox uses a seeded experiment snapshot and local checkout validation.
4. **How does this differ from agents that create flags or clean them up?** FalseGreen addresses the incident after a flag exists. It verifies what the flag actually changed in the application and preserves a separate decision about whether the experiment can roll out.
5. **Can the coding agent change a flag by itself?** The MCP tools expose reads only. The connected approval and undo handlers require the operator token and a current proposal. Keep the operator and Flagsmith write credentials outside the agent's access.
6. **Why is rollout held after checkout recovers?** The two successful readbacks verify containment. Rollout also requires trustworthy experiment and cohort evidence. The sample in this run still fails the allocation check.
7. **What did the benchmark prove?** In the instrumented pair, alert to publication went from 76.6 seconds manually to 15.8 with FalseGreen. Both workflows verified the checkout paths. FalseGreen automated those checks and saved a receipt. It finished the full task faster in one pair and slower in the other. [Trial breakdown](timing-trial.md)
8. **What happens if Flagsmith or the checkout validator is unavailable?** The gate stays closed and the workbench reports missing evidence. A readback recheck can verify an acknowledged change once the provider recovers. The sandbox gives judges a separate rehearsal path.
9. **What would make you trust the exposure explanation in production?** The replay has a known omission point and reconciles aggregate counts with Flagsmith. For a production diagnosis, I would correlate assignment and delivery records by identity and check each handoff.
10. **What would another team need to adopt it?** A Flagsmith experiment, reconciled cohort evidence, and a dry-run checkout validator that uses the app's normal flag evaluation and request checks. The current policy is scoped to the Enterprise and Pro scenario. [Integration contract](../README.md#integrate-your-checkout)
