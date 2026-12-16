## Why

OpenSpec strict validation rejects requirement prose longer than 500 characters. These requirements keep every original sentence and every existing scenario. Sentences that do not fit in the 500-character requirement body move, unchanged, into a continuation scenario. No behavior is added or removed. This change covers 10 requirements because the CLI rejects a change with more than 10 deltas.

## What Changes

- Shorten each listed requirement body to at most 500 characters by keeping its leading normative sentences.
- Move every remaining original sentence, unchanged, into a continuation scenario on that same requirement.
- Keep every existing scenario heading and its steps.
- Leave behavior, requirement names, and scenario headings unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `manual-reflect-queue`: No host or protocol changes; Manual reflections start background inquiries
- `omp-host-support`: Configuration and presentation belong to the active host
- `reflection-completed-hook`: Valid final reflections publish a completion hook; Non-final reflection paths remain silent
- `reflection-private-execution`: Reflection uses the shared private execution contract; Trigger-time source capture precedes non-blocking execution; Source currentness tolerates ordinary progress but rejects takeover; Only a current durable result authorizes feedback; Cancellation remains exact and preserves abort hold

## Impact

Specification wording only. Runtime behavior, configuration, tests, and other requirements stay as they are.
