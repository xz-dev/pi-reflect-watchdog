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

- `reflection-runtime-accounting`: Delayed refresh does not accumulate timer drift; Loop values derive from Pi branch history; Children contribute through the existing process domain; Plugin pause controls are absent
- `turn-end-reflection`: Ineligible decisions do not become deferred automatic intent
- `user-takeover-cycle-reset`: Terminal abort starts a fresh cycle; Session navigation resets memory time and rebuilds loop views; Post-abort inhibition requires explicit user re-entry; Cancellation distinguishes plugin work from native residue
- `watchdog-background-status`: Reflect implements the canonical joint presentation contract

## Impact

Specification wording only. Runtime behavior, configuration, tests, and other requirements stay as they are.
