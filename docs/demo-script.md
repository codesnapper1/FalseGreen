# FalseGreen · Two-minute Track 02 demo

## Three-sentence pitch

FalseGreen helps release engineers recover a broken checkout while protecting the integrity of a Flagsmith experiment. It traces where exposure counts diverged, asks a human to approve one containment flag, and verifies the same two checkouts before and after. The team gets a receipt showing what recovered and what still blocks rollout.

## Recording preflight

- Open the connected workbench and the containment flag in the same dedicated Flagsmith environment. Keep the environment and synthetic traffic labels visible. Hide the operator token and all credentials.
- Refresh the existing experiment results in Flagsmith and run `npm run traffic:replay -- --reconcile` to match the existing manifest to the new result timestamp. This reuses the same replay. Run `npm run flagsmith:setup` and confirm that the workbench shows both the exposure trace and the checkout validator.
- The latest verified run left containment on. In the dedicated demo environment, use **Review undo** and approve that exact reversal before recording a fresh approval. Confirm that the flag is off and that the Enterprise probe reproduces 422. Keep the connected workbench ready for a fresh audit.
- Keep the sandbox ready on a separate instance. If Flagsmith or the checkout validator drops during a live presentation, show the connected recording or switch to the labeled sandbox. If a write has already been attempted, run the audit and recheck the flag and checkout before proposing another change.

## Two-minute script

| Time | Show | Say |
|---|---|---|
| 0:00–0:10 | Workbench with the connected synthetic run | “Our replay assigned 178 checkouts to Express. Only 73 appeared in Flagsmith, and Enterprise checkout was failing. Would you ship?” |
| 0:10–0:30 | Run audit and open **Trace exposures**. Keep the three counts and configured split visible. | “FalseGreen compares what the replay assigned, what it queued, and what Flagsmith recorded. The replay deliberately omitted 105 Express events before sending. The two sides agree on 73 recorded Express exposures.” |
| 0:30–0:55 | Show Enterprise Express 422, Pro Express 200, and the exact flag proposal. Briefly show the off value in Flagsmith. | “Enterprise Express skipped the required VAT and purchase-order fields. Pro passes. I’m approving a separate containment flag that routes eligible Enterprise checkouts to Standard while preserving experiment assignment.” |
| 0:55–1:15 | Approve in the workbench. Refresh the same flag in Flagsmith and show it on. | “I approve this specific change. The CLI applies it, and here is the resulting value in Flagsmith’s own dashboard.” |
| 1:15–1:42 | Show both checkout readbacks side by side and expand the rollout blocker. | “The same Enterprise identity is still assigned Express and now completes on Standard. Pro still completes on Express. The 50/50 experiment still has about a 70/30 recorded split, so the rollout stays held.” |
| 1:42–2:00 | Copy the audit summary and leave the two checkout results on screen. | “The engineer gets one receipt for the failure, the approved change, both checkout results, and the remaining release blocker. That is the handoff from checkout recovery to experiment investigation.” |

If the local run shows different counts, use the counts on screen. If you include the benchmark in the video, lead with the instrumented pair and show the first result on the same slide. Say “In the FalseGreen-first trial, one operator finished in 28.8 seconds with FalseGreen versus 79.1 seconds manually. Flagsmith’s version history shows the gap opened before the flag change. The manual-first trial went the other way.”

## Likely judge questions

1. **Why use this if Flagsmith and Gavel already flag sample-ratio mismatch?** FalseGreen ties the warning to the assignment and queue stages in a reconciled replay. In the same workflow, a human approves an application-level mitigation and sees two concrete checkout outcomes.
2. **Did you prove a production root cause?** The replay deliberately skipped records at enqueue time. Its aggregate counts match the real Flagsmith metric snapshot. Establishing a real incident’s root cause would require identity-level instrumentation at each boundary.
3. **What keeps the agent from changing production on its own?** The reviewer can read and audit. A separate operator token and explicit approval of the current proposal are required for the write. The server rechecks the baseline, records approval intent, and serializes connected writes.
4. **The checkout is fixed, so why is the rollout still held?** The probes verify containment for two known identities. A broader release requires current experiment and cohort evidence, including an acceptable allocation and a credible interval wholly above zero.
5. **What happens when the provider or application flakes during the demo?** Missing required evidence holds the gate, and the operator can reconcile readback without another write. Missing optional replay evidence hides the trace and leaves the live audit usable. The sandbox provides the same walkthrough with labeled fixture evidence.
6. **Where did the time difference come from?** In the FalseGreen-first pair, the manual flag change was published 76.6 seconds after the alert, versus 15.8 seconds with FalseGreen. The manual dashboard, checkout checks, and flag review were timed together. FalseGreen took longer after publication and needed a verification recheck. The net difference was 50.3 seconds in that pair. The manual-first pair was 16.8 seconds slower with FalseGreen. [Trial setup and results](timing-trial.md)
7. **Could another team use it?** The read path can connect to a different Flagsmith environment and a custom dry-run validator. The current incident policy is built around Enterprise and Pro checkout and a separate containment flag.
