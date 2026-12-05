## Context

Pi uses the packaged adapter; OMP uses a separate guarded file adapter and before-model stop gate.

## Goals / Non-Goals

Match timing, permissions, cancellation and retry behavior across the two adapters. Preserve the five-field result and existing evidence allowance.

## Decisions

Return control to the shared driver after the last helper batch settles. On the next request OMP activates only the guarded write and reports the same boundary as Pi. Keep validation, safe errors and retry accounting in the shared driver.

## Risks / Trade-offs

Prove helper results remain visible, no acknowledgement is requested and a fabricated helper still has no effect after changing the tool list.
