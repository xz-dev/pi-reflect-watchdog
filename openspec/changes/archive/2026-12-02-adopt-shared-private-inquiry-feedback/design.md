## Context

`src/watchdog.ts` already runs the file-based shared private inquiry, attaches to child events, and publishes correlated outcomes. Reflect owns the Pi/OMP host adapters. See the [shared contract and rollout](https://github.com/xz-dev/pi-extension-utils/blob/main/openspec/changes/archive/2026-12-02-share-private-inquiry-feedback/design.md).

## Goals / Non-Goals

**Goals:** Adopt shared feedback, progress, and diagnostics with unchanged reflection outcomes and host parity.

**Non-goals:** Change reflection triggers, activity/loop accounting, result schema, intermediate-warning policy, host support, or completion/hook/steering semantics.

## Decisions

1. Keep the existing result parser and schema; provide its short five-field reminder to the shared correction builder. For a mixed/forbidden submission or invalid result use the shared safe reason, retaining the same valid observations and bounded retries.
2. Project shared stages onto the existing Reflect widget and RPC status via the existing host adapters; retain counters, terminal width priority, cancellation scope, and optional content-free deltas. Keep Reflect's intermediate-warning behavior, two-row bounded final-error preview, and full verified path. Neither display nor diagnostics may act as a result or trigger publication.
3. Keep three whole attempts, three terminal answers per child and ten admitted evidence calls per operation, including retries. Keep exact-child metadata correlation and Reflect's continuation and hook gates locally; progress cannot authorize them.

## Risks / Trade-offs

- **Host parity or stale events** → Test Pi and OMP on their supported paths, including delayed child events and exact operation cleanup with an independent Continue row. Validate affected existing Lean models at apply time if the represented transitions change.

## Migration Plan

Pin the same distributable candidate as TODO. The current implementation session integrates Reflect next, verifies both host adapters, and then proceeds to Continue. A consumer rollback does not require reverting any other plugin.
