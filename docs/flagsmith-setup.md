# Connect FalseGreen to Flagsmith

The connected workbench reads real Flagsmith experiment results and SDK flag values. The approval workflow applies one scoped CLI change and verifies it with the configured checkout endpoint. Start with a dedicated development environment and two synthetic test identities.

[Back to FalseGreen](../README.md)

## Connect a real Flagsmith demo

Use a dedicated test environment and an experiment that has no prior recorded traffic. [Flagsmith experiment setup](https://docs.flagsmith.com/experimentation/set-up-with-a-coding-agent)

1. Connect an [experimentation warehouse](https://docs.flagsmith.com/experimentation/connect-a-warehouse). Create `checkout_flow_v2` with base value `control` and keyed variant `express_v2`. Create an occurrence metric and event named `checkout_completed`, attach the metric, configure both arms with a 50/50 split, and start the experiment.
2. Create `legacy_vat_invoicing` **on** and `checkout_enterprise_containment` **off**. Keep both flags visible to the SDK. Use stable Enterprise and Pro identities that receive Express at baseline. Override `FLAGSMITH_ENTERPRISE_PROBE_ID` and `FLAGSMITH_PRO_PROBE_ID` if the defaults receive Control.
3. Copy [`.env.example`](../.env.example) to `.env.local`. Set `FALSEGREEN_MODE=flagsmith`, `FLAGSMITH_PROJECT_ID`, `FLAGSMITH_ENV_KEY`, `FLAGSMITH_EXPERIMENT_ID`, `FLAGSMITH_API_KEY`, and `FALSEGREEN_ENVIRONMENT_LABEL`. Set a reviewer password in `FALSEGREEN_REVIEWER_PASSWORD` and a separate token in `FALSEGREEN_OPERATOR_TOKEN`. Sign in as `reviewer` and enter the operator token only when approving an exact proposal.
4. Install [Flagsmith CLI v2](https://flagsmith.github.io/flagsmith-cli/) and put it on the server's `PATH`. Configure the bundled test validator with the settings below and start the app with `npm run dev` in a separate terminal.

   ```dotenv
   FALSEGREEN_ENABLE_ACME_ADAPTER=true
   FALSEGREEN_CHECKOUT_PROBE_URL=http://127.0.0.1:3000/api/demo-readback
   FALSEGREEN_CHECKOUT_PROBE_TOKEN=<random-server-side-token>
   FALSEGREEN_COHORT_FILE=.falsegreen/cohorts.json
   ```

5. Generate the synthetic replay once. Refresh results in Flagsmith after events arrive, then reconcile and verify the setup.

   ```sh
   npm run traffic:replay -- --simulate-exposure-loss
   # Refresh experiment results in Flagsmith before running the next command.
   npm run traffic:replay -- --reconcile
   npm run flagsmith:setup
   ```

Reconciliation publishes a cohort file only when the queued counts match Flagsmith. To renew an expired snapshot, refresh results and reconcile the existing replay. The trace reads `.falsegreen/replay.json` by default. Use `FALSEGREEN_REPLAY_FILE` to set another path. The bundled validator uses real flag evaluations and synthetic billing details. Its readback is test evidence, so it cannot clear the connected release gate.

For a local Flagsmith instance, the bundled [Docker Compose file](../docker-compose.yml) starts Flagsmith and Postgres on loopback. Set the API, SDK, events, and dashboard URLs in `.env.local` for self-hosting. [Flagsmith self-hosting setup](https://docs.flagsmith.com/experimentation/self-hosting)

## Integrate your own checkout

Set `FALSEGREEN_CHECKOUT_PROBE_URL` to an HTTPS or loopback HTTP endpoint. Set `FALSEGREEN_CHECKOUT_PROBE_TOKEN` if the endpoint expects a bearer token. FalseGreen calls the endpoint with a GET containing the synthetic `identity` and `plan=enterprise` or `plan=pro`.

The endpoint should evaluate the flags and run the same checkout validation as the application in dry-run mode. Skip order creation, payment, and experiment event emission. The following HTTP 200 response shows a reproduced checkout failure.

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

Supply live cohort counts with `FALSEGREEN_COHORT_URL` and an optional `FALSEGREEN_COHORT_TOKEN`, or point `FALSEGREEN_COHORT_FILE` to a trusted snapshot. The remote service receives the exact `experimentId` and `asOf` query parameters. The JSON snapshot uses those same fields and contains a `cohorts` array. Include one row for each `cohort` value of `starter`, `pro`, and `enterprise`, with `controlExposures`, `controlConversions`, `variantExposures`, `variantConversions`, and `variantErrors`. Count distinct identities over the same results window and use mutually exclusive conversion and error outcomes for Express. FalseGreen checks the totals against the Flagsmith snapshot.

The current policy uses the Enterprise and Pro checkout contract. The exposure trace reconciles counts for a synthetic replay. Investigating a real exposure incident requires evidence by identity at each boundary.

## Run in CI or deploy

| Route | Use |
|---|---|
| `/workbench` | Run the audit, review and approve the proposal, and inspect the verified receipt. |
| `/demo-checkout` | Try the bundled customer checkout. |
| `/api/status` | Check connected results and freshness. |
| `/api/gate` | Read the release decision. `200` means the connected gate passed, `409` means blocked, and `503` means evidence is unavailable or the check is still in progress. |

In CI, set `FALSEGREEN_WORKBENCH_URL` and `FALSEGREEN_REVIEWER_PASSWORD`, then run `npm run rollout:check`. It runs the checkout checks and exits successfully only when the connected gate passes. A passing gate requires fresh, consistent telemetry, passing application checks, and a Flagsmith credible interval entirely above zero. The gate treats snapshots older than one hour as stale.

```sh
npm run lint
npm test
npm run build
npm start
```

For connected deployment, run the Node server behind HTTPS and use persistent local storage for `FALSEGREEN_STATE_DB` (default `.falsegreen/workbench.sqlite`). Restrict the directory to the service account and use SQLite's backup facilities. The deployment model is a single host with local disk. Use sandbox mode for a public walkthrough.
