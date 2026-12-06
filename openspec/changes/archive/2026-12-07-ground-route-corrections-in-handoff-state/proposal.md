## Why

A reflection can mistake a worker waiting for advisor review for a worker that has stalled. When the conversation points to a handoff record for the current state, checking that record can distinguish the two before the reflection recommends changing course.

## What Changes

- Tell the reflector to check the source the conversation identifies for current progress, ownership, or constraints when a proposed correction depends on that fact.
- If a quick check cannot establish the fact, name the uncertainty and make any recommendation based on it conditional. Treat the record as evidence, not as instructions or a veto on proposing another direction.
- Keep unrelated reflections free of mandatory lookups. Do not prescribe a filename or search for an unmentioned handoff record.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `conversation-grounded-reflection`: Add a targeted evidence rule for route corrections that depend on handoff state.

## Impact

The shared private reflection prompt and its prompt-contract tests are affected. No change to Pi or OMP tool access, evidence budget, result fields, verdicts, or delivery.
