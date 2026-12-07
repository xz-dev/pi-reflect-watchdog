## Context

See [proposal.md](proposal.md) for the motivation. `src/branch-accounting.ts` finds the selected branch's most recent valid result/completion pair and computes the inclusive loop cooldown. `src/watchdog.ts` uses that state for automatic admission and status. Pi and OMP share this logic and both timestamp their session entries. The existing display ticker runs during activity or reflection progress, but currently stops when both are absent.

## Goals / Non-Goals

**Goals:** Use one cooldown decision for dispatch and status, reconstruct it from branch history, and make expiry visible even when idle.

**Non-Goals:** No new session fields, migration, configuration knob, host-specific policy, or automatic wake/dispatch timer. Do not change eligible-loop filtering, the inclusive boundary, or the task/activity clocks.

## Decisions

1. **Use the timestamp of the already-matched completion marker.** Extend the existing lookup rather than scan for an independent timer anchor. Pass an explicit current wall-clock time and a duration derived from effective `taskMinutes` into the cooldown calculation. Keep the ratio named and tied to the task limit, converting units before multiplying so an odd task-minute limit retains its half minute. A missing or invalid timestamp falls back to loop-only cooldown for that completion. A countdown based on task elapsed time would pause while idle and restart on task resets; a standalone in-memory deadline would be lost on reload or branch selection. Do not repurpose the existing monotonic progress clock for a wall-clock timestamp.
2. **Combine the two conditions before projecting status.** Preserve `loopsSinceReflect <= loopBudget` and the existing remaining-loop calculation. With a valid deadline, the gate is active only if the loop condition holds and `now < deadline`. Use the same state in `considerFreshCompletion` and the status projection; neither the rounded duration nor a zero remaining-loop count determines the gate. Keep the admission call site on the existing valid-completion path.
3. **Reuse the display ticker for idle countdowns.** Keep it alive while a timed cooldown is visible, in addition to its existing activity/progress conditions. Recompute from the clock on each refresh rather than decrementing a counter. Use the existing renderer's duration formatter and lifecycle fences; stop the extra idle refreshes once the label clears or the widget loses its scope. A deadline-only wake would clear the label but would not provide a live countdown; a separate repeating timer would duplicate lifecycle cleanup.

## Risks / Trade-offs

- A system clock correction may move the countdown → reconstruct from the host's wall clock on every read so it also catches up after sleep, without accumulating refresh drift.
- At exactly N, the label can show `0 loops` even though cooldown still applies → gate label presence on the cooldown decision and cover this intentional boundary in tests.
- Expiry may coincide with a completion or branch switch → evaluate with the current branch and clock in the fresh-completion path; keep refresh fenced and display-only.

## Migration Plan

No data migration. Existing paired records with usable timestamps immediately use the deadline; other paired records keep loop-only behavior. Rolling back restores the previous loop-only behavior without a history rewrite.
