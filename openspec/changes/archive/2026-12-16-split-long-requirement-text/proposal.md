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

- `conversation-grounded-reflection`: Contextual third-party perspective; Optional branch-scoped history recovery hint; Quick uncertainty-driven tool use; Check designated handoff state before recommending a route correction; Reconsideration rather than a prevalidated handoff; Reflection feedback uses trigger-specific model-facing roles; Persisted handoffs preserve trigger-specific delivery
- `manual-reflect-queue`: Reflection inquiries remain serialized; Visible queued state; Withdrawal before dispatch

## Impact

Specification wording only. Runtime behavior, configuration, tests, and other requirements stay as they are.
