## Why

OpenSpec strict validation rejects requirement prose longer than 500 characters. These requirements keep every original sentence and every existing scenario. Sentences that do not fit in the 500-character requirement body move, unchanged, into a continuation scenario. No behavior is added or removed. This change covers 9 requirements because the CLI rejects a change with more than 10 deltas.

## What Changes

- Shorten each listed requirement body to at most 500 characters by keeping its leading normative sentences.
- Move every remaining original sentence, unchanged, into a continuation scenario on that same requirement.
- Keep every existing scenario heading and its steps.
- Leave behavior, requirement names, and scenario headings unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `watchdog-background-status`: Reflection stages identify actual private work; Progress and accounting remain separate; Reflection cleanup cannot affect another operation; Responsive progress preserves private delivery boundaries; Status shows both automatic cooldown limits
- `watchdog-inquiry-diagnostics`: Reflect retains exact-child evidence for final inquiry failure; Reflect exposes terminal execution and validation failure paths once; Reflect displays only the last error within two terminal rows; Reflect diagnostics preserve isolation and slot release

## Impact

Specification wording only. Runtime behavior, configuration, tests, and other requirements stay as they are.
