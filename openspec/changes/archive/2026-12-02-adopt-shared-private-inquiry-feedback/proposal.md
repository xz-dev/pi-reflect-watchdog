## Why

Reflect already shares inquiry execution and offers clear status and terminal failure output, but still implements progress projection, correction text, and diagnostics locally. Adopting the library keeps Reflect's operator experience without maintaining separate mechanics.

## What Changes

- Use common source-classified rejection feedback, correction composition, progress projection, and final failure formatting for the private reflection path.
- Keep Reflect's existing intermediate warning policy, status/RPC behavior, exact-child evidence, two-row last-error preview, and business outcome/continuation rules.
- Keep the existing Pi and OMP hosts, three whole attempts and three terminal answers per child, and the bounded read-only evidence allowance. Do not require another plugin to run.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `reflection-response-contract`: Send distinct, safe, actionable corrections for different private file-result rejections without changing the reflection schema or retry allowance.

## Impact

`src/watchdog.ts`, `src/reflection-protocol.ts`, widget and host adapters, package pins, and focused tests. Depends on [`pi-extension-utils:share-private-inquiry-feedback`](https://github.com/xz-dev/pi-extension-utils/blob/main/openspec/changes/archive/2026-12-02-share-private-inquiry-feedback/proposal.md), which owns the coordinated implementation order and verification.
