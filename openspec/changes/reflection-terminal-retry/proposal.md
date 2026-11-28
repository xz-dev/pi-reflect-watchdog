## Why

When a private reflection fails after native provider recovery or same-child result corrections, it cannot recover until a subsequent trigger admits a different reflection. Reuse the shared inquiry recovery needed by TODO audit rather than creating a second failure loop in Reflect.

## What Changes

- Opt into one initial whole inquiry attempt and at most two immediate replacements through `pi-extension-utils/private-inquiry`, including runtime setup failures and unexpected inquiry errors. Keep one reflection reservation and the original anchor, prompt and model; cancel silently on lost authority. Do not add a public retry setting.
- Fork a fresh private child and result directory for each attempt that reaches execution. Each child has up to three terminal answer attempts, but the original ten evidence calls are shared across all children and corrections; a designated `write` alone remains available at zero.
- Preserve same-child correction warnings. Report a terminal failure only after the final failed attempt, with its last error and verified child path or an unavailable reason. Never use an earlier attempt's path as a substitute.
- Bind private result provenance and observations to the exact child and whole-attempt ordinal. A recovered reflection publishes the existing result, completion hook and continuation once, only from the accepted child. Parent publication is not retried.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `reflection-private-execution`: one child per whole attempt, with one logical reflection, one held slot and unchanged publication authority.
- `reflection-response-contract`: native provider recovery and same-child result correction remain separate from the whole-attempt policy; evidence remains bounded per reflection.
- `watchdog-inquiry-diagnostics`: report once after final whole-attempt failure using only the final attempt's evidence.

## Impact

`src/extension.ts`, its private-driver, drain and packaged regression tests, and affected process models. Depends on an installable revision from `pi-extension-utils` change `retry-private-inquiry-attempts`; update dependency, lock and trust metadata together. The matching TODO consumer is `retry-private-audit-inquiries`. No configuration change or extra parent turns are introduced.
