## Context

`runPrivateReflection` freezes source and prompt before awaiting setup, but currently acquires the runtime outside the executor and uses attempt `1` for every private-source correlation. `forkObservedChild` already projects exact-child activity and collects only the assistant appended after its own final prompt. The paired shared change `retry-private-inquiry-attempts` adds the opt-in retry boundary and owns the budget and cleanup.

## Goals / Non-Goals

- Preserve one admission, frozen inputs, cancellation and existing durable publication semantics.
- Use the shared policy rather than an outer Reflect loop. Do not add user configuration, a parent retry, or a second diagnostics path.

## Decisions

1. Pass lazy runtime acquisition to the shared executor with `wholeAttemptLimit: 3`. Keep the extension's existing runtime cache. Use a stable inquiry ID and a new correlation with the supplied ordinal on each attempt, clearing earlier source and child progress. Separate this ordinal from the same-child counter shown for correction; the existing observer keeps reporting invalid answers rather than provider retries.
2. Wrap each returned child using its immutable correlation. Ignore stale child observations and captures; detach subscriptions on cleanup and accept only source bound to the current correlation and returned session ID. Keep the full result, marker, hook and continuation transaction outside the shared loop. This avoids duplicate durable effects, unlike retrying the entire consumer handler.
3. Keep the ten-call allowance in the shared executor across all forks. The same child's corrections keep their three-answer limit. Only the exhausted operation's final error and verified session evidence reach the existing warning formatter. Cancellation or recovery cannot emit a terminal warning.

## Risks / Trade-offs

- Losing-child callbacks may arrive late. Tests must signal after a replacement begins and verify the winner's correlation, progress and activity are not overwritten.
- A replacement must never be interpreted as another threshold crossing or restore authority after takeover. Use the existing operation slot and signal for the entire retry chain.

## Migration Plan

Pin the verified, installable `pi-extension-utils` revision, update lock/trust metadata and opt in. Reverting the pin and adapter together restores one attempt; no persisted migration is needed.
