# Matched operator timing trial

Measure how long the same developer takes to diagnose the checkout failure, approve the containment change, verify both checkout identities, and make the rollout decision in a dedicated Flagsmith test environment.

## Human trial results

On November 28, 2026, the same operator completed two pairs using preconfigured tools and the same connected Flagsmith Development snapshot and synthetic checkout identities. The order was reversed in the second pair.

| Pair and order | Manual Flagsmith | FalseGreen | Observed difference |
|---|---:|---:|---|
| 1 · Manual first | 30.389 s | 47.139 s | FalseGreen took 16.750 s longer |
| 2 · FalseGreen first | 79.127 s | 28.804 s | FalseGreen took 50.323 s less |

Both methods recovered Enterprise from Express (422) to Standard (200), preserved Pro on Express (200), and held rollout in each pair. FalseGreen also saved a verified change receipt. The result reversed between pairs. These two observations from one operator do not establish reliable time savings or isolate what made the manual run slower in pair 2.

### Where the second pair differed

Flagsmith's feature version history confirms the enabled flag was published at 14:27:11.387 UTC in the FalseGreen run and 14:29:16.805 UTC in the manual run. Both entries belong to the same containment flag. The intervals below use those publication times and the benchmark's alert and stop times. [Flagsmith Management API](https://docs.flagsmith.com/integrating-with-flagsmith/flagsmith-api-overview/management-api)

| Interval | Manual Flagsmith | FalseGreen |
|---|---:|---:|
| Alert to published flag change | 76.586 s | 15.813 s |
| Published flag change to final hold decision | 2.541 s | 12.991 s |

The manual run spent 60.773 seconds more before publication. The manual workflow uses the experiment dashboard, baseline checkout checks in a separate terminal, and the feature flag screen. Those steps were timed together, so the logs cannot assign the extra time to any one of them. FalseGreen presented the experiment evidence, failed checkout, and approval proposal in one workflow. After publication FalseGreen spent 10.450 seconds more. Its initial readback required a recheck before the operator entered the hold decision. The net difference was 50.323 seconds in this pair.

In pair 1, the FalseGreen receipt was verified 40.377 seconds after the alert, and the operator entered the hold decision 6.762 seconds later. Pair 2 recorded a 0.671-second audit, 9.482 seconds from audit completion to approval start, 7.231 seconds in approval, and 2.487 seconds from approval completion to verified recheck. The operator entered the hold decision 5.663 seconds after verification.

## Instrumented web app follow-up

A subsequent connected run on November 28 at 7:53 p.m. IST took **22.780 seconds** from server audit start to the first verified readback. The checkout and rollout outcomes matched the human trial.

| Interval | Time |
|---|---:|
| Server audit | 1.674 s |
| Audit completed to server approval start | 9.256 s |
| Server approval | 8.266 s |
| Approval completed to verified recheck | 3.584 s |

Inside approval, the flag write took 1.950 seconds and the initial checkout readback took 4.548 seconds. That initial readback could not verify the change. A recheck verified both checkouts. The web app measured from server audit start to verification. The earlier matched trial measured from alert to the operator's final hold decision, so a speed comparison requires a new matched pair with shared endpoints.

## Connected integration comparison

On November 28, 2026, one agent ran both workflows against the same fresh Flagsmith Development snapshot using preconfigured local tools and synthetic traffic. The direct tools ran first. Each run started with containment off, Enterprise Express returning 422, and Pro Express returning 200.

| Method | Time to verified outcome |
|---|---:|
| Direct Flagsmith API, CLI and checkout dry-run | 6.733 s |
| FalseGreen audit, proposal approval and checkout verification | 9.460 s |

Both runs changed only the containment flag. The same Enterprise identity recovered on Standard (200) and Pro stayed on Express (200). Both held rollout against the same 50/50 plan and 172 Control versus 73 Express exposures. FalseGreen took 2.727 seconds longer in this pair. Its workflow checked the current proposal and baseline, recorded the change receipt, and returned the remaining release blockers.

The initial attempt was discarded because SDK propagation outlasted the between-run reset check. Timing excludes setup and the reset between runs. It includes CLI and network latency and excludes time for human navigation, diagnosis, and approval deliberation.

## Prepare both methods

1. Run the connected workbench at `http://127.0.0.1:3001/workbench`. Keep the same experiment and Acme synthetic identities for both methods. Open the Flagsmith dashboard, FalseGreen, and two terminals in the repo before timing.
2. Restore `checkout_enterprise_containment` to **off**. The baseline is Enterprise Express 422 and Pro Express 200. Refresh experiment results in Flagsmith, then run `npm.cmd run traffic:replay -- --reconcile`. That command reconciles the existing replay. It sends no new synthetic events.
3. Run `npm.cmd run trial:time`. Enter `manual` or `assisted` for the first run. On macOS and Linux, use `npm` in place of `npm.cmd`.

## Perform the two runs

- **Manual** uses the Flagsmith experiment and feature flag screens. In the second terminal, run `npm.cmd run trial:time -- --manual-check` to inspect the raw dry-run checkout results. Review and enable the containment flag in Flagsmith, confirm the enabled value, then run the same dry-run command again. Use the experiment results to make the release decision.
- **Assisted** uses **Run audit** in FalseGreen, followed by approval of the exact proposed flag change. Read the resulting flag value, both checkouts and the release decision in the verified receipt.

The timer starts when it shows the incident alert. Enter the release decision when both checkouts have been verified. Restore containment to **off** between runs, after timing stops. Keep the same experiment snapshot throughout.

The timer checks the live flag, Flagsmith snapshot, and direct dry-run checkout outcomes for each run. It also requires a new workbench receipt for the assisted run. A validated pair is saved under `.falsegreen/trials/`.

For new assisted runs, the terminal and saved JSON include the measured server phases for the audit, approval preflight, Flagsmith write, checkout readback, and rollout evidence. The output also measures the gaps before the audit and between audit and approval. Those gaps include browser and operator time, so they are not pure review timings. A manual run still measures the full task from the alert to the operator's decision. Older receipts have only their original timing data.

Report both observed times, order, and the fact that one developer used preconfigured tools and the same synthetic incident. The second run may benefit from familiarity. Repeat with more operators and alternate the order before generalizing the result.
