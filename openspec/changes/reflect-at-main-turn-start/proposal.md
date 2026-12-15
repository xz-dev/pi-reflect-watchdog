## Why

A main agent can reach a reflection limit on its final answer. Starting a private inquiry at that point spends tokens even if no further main turn occurs. A deferred trigger would also require maintaining a decision across input, cancellation and ownership changes.

## What Changes

- **BREAKING**: Move the main agent's automatic threshold and cooldown decision, source capture and private launch to its actual ordinary `turn_start`. A tool-driven next turn counts. No further main start means no inquiry caused by the main completion.
- Keep main `turn_end` for validating and counting completed work only. Do not test limits, reset the reminder window, reserve a slot or save a pending trigger there.
- Preserve the independent decision on an authenticated participating child's fresh completion, including while main is idle. Keep `/reflect`, cancellation, user takeover, accounting rules and cooldown limits unchanged.
- Preserve result-time delivery: a valid durable result still steers busy Pi, follows earlier work on busy OMP, or wakes an idle main once. This does not depend on another natural turn.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `turn-end-reflection`: Distinguish main turn starts from child completions. Retain the existing capability path.
- `omp-host-support`: Use the same main decision boundary on OMP while retaining complete-batch accounting.
- `user-takeover-cycle-reset`: Evaluate the fresh cycle at the new boundary, never on reset itself.
- `reflection-private-execution`: Align the next permissible automatic decision after stale cleanup.
- `conversation-grounded-reflection`: Align compatibility and cooldown scenarios without changing reports, hooks or continuations.

## Impact

The change affects the Pi and OMP lifecycle adapters, `src/watchdog.ts`, and tests that currently treat a main completion as permission to launch. Reuse the process domain's contributor identity and counters. Update the README and affected process models during implementation. No configuration, protocol, persisted entry, package dependency or change to another plugin is required.
