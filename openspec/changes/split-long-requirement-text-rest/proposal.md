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

- `reflection-private-execution`: OMP private forks never retarget the parent; OMP private tools cannot escape the evidence profile
- `reflection-response-contract`: Reask prompt states the same response shape; Provider failures stay outside result correction; Submitted arguments preserve the result data contract; Invalid owned submissions stay in the bounded correction flow; Abort outcome takes precedence over response validation; Private prompts teach file submission; Private reflection correction distinguishes submission failures
- `reflection-runtime-accounting`: Official aggregate activity controls memory clocks

## Impact

Specification wording only. Runtime behavior, configuration, tests, and other requirements stay as they are.
