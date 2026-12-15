## Context

Both adapters validate persisted ordinary responses and call `completeTurn`. The process domain counts accepted work before notifying `subscribeCompletions`. Today `src/watchdog.ts` sends every such notification to `considerFreshCompletion`, which evaluates limits, checks cooldown, reserves a private inquiry and resets the reminder window. The same subscription receives main, local child and remote child completions. Successful delivery is a separate path in `finishReflection`.

## Goals / Non-Goals

**Goals:** Move only the current main's automatic decision to the start of a real ordinary turn. Preserve valid completed-work accounting, independent child triggers and exactly one native handoff for a valid durable result.

**Non-Goals:** No new threshold, waiting flag, transport event, callback wake, result format or cooldown policy. No change to manual admission, private retries, child work, or the other watchdogs.

## Decisions

### 1. Split the two sources of decisions

Keep `turn_end` validation and `completeTurn` on Pi and OMP. Main completion still updates root and all-loop counts once. It does not inspect limits, capture a source, reserve, reset the reminder window or save a decision. Use the existing local producer identity (`attachmentInstance` relative to the current owner) to exclude the owner's own completion from the decision subscription. Keep accepted same-process and authenticated remote child completions on their existing immediate path. Do not identify children by process alone: main and an ordinary child can share a process.

Connect both adapters' ordinary main `turn_start` to the shared evaluator. A start is one host turn, including one after tools, not a new user prompt or a session attachment. Use the current session, claim and scope; private inquiry turns and child starts cannot enter this path. Do not substitute `agent_start`, predict continuation from a stop reason, or set a flag at completion. None of these guarantees a real next turn.

### 2. Make one decision with current facts

At a main start refresh the accepted counters and working time through the existing process domain. Do not use the UI sample or increment loops for the new turn. Apply any explicit-input reset and validate current ownership, configuration, abort hold and the active slot before admission. Recheck scope after any asynchronous refresh. A new input must not authorize the previous cycle, even if prompt message events follow `turn_start`.

Share the existing root/all/task OR test, cooldown, reservation and reminder reset with the child path. Use the qualifying child's accepted snapshot on that path. Freeze the current replayable source, model and thinking level synchronously when reserving, before notifying observers or starting asynchronous work. Preserve the existing one-slot guard and consume each reached reminder window once, including cooldown skips. An overlapping child and main start must not submit the same work twice. Do not reserve while blocked or retry a blocked decision on settlement. A later independent boundary reads current facts again.

### 3. Keep result handling separate

Do not move completion hooks or delivery to `turn_start`. Only a current, durably recorded result and completion marker allow the usual hook and ordinary continuation. Preserve both `NO_ISSUE` and `ROUTE_CORRECTION`, role projection, busy Pi steering, busy OMP follow-up order and one idle wake. Manual queue release is not automatic evaluation. A feedback-driven ordinary start uses the same cooldown and reset rules as other starts.

## Risks / Trade-offs

- [No next start] → A final main answer alone no longer consumes a limit or launches a private child. A participating child can still trigger independently; isolate the two cases in tests.
- [Completion and start race] → Assert accepted counts before evaluation, current-scope identity, one reservation and one reminder reset. Cover local and remote children, duplicate observations and ownership replacement.
- [Older specifications equate completion with admission] → Change the conflicting requirements together. Retain the `turn-end-reflection` path for existing references. Align its historical purpose text during implementation, not by renaming the capability.

## Migration Plan

Ship both adapters with the shared runtime. Rebuild from existing branch history and reset markers without replaying old completions. No configuration or wire migration is needed. Restore the prior package to roll back. Do not republish or retract accepted feedback on reload.
