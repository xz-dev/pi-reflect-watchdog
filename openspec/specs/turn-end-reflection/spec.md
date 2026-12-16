# turn-end-reflection Specification

## Purpose
Account for each valid ordinary turn at `turn_end`. Admit automatic reflection only at a real ordinary main `turn_start`, including the next turn after tools, or at a fresh participating-child completion. Do not interrupt execution, manufacture a turn, or turn timer observations into scheduled work.

## Requirements

### Requirement: Ineligible decisions do not become deferred automatic intent
The watchdog SHALL retain at most one outstanding inquiry, including its submitted, executing and correcting states. A main start or participating-child completion observed while an inquiry is outstanding or a native-abort hold applies SHALL NOT queue or latch another automatic reflection.

#### Scenario: Time crosses the limit during a long-running turn
- **WHEN** the one-second clock crosses its time limit while the current ordinary main turn is still running
- **THEN** the display advances but neither that observation nor the main turn's end evaluates or latches a request
- **AND** absent a separate child completion, only the next ordinary main start can evaluate the limit.

#### Scenario: A child finishes while reflection is active
- **WHEN** a child completion reaches a limit while an inquiry is outstanding
- **THEN** its eligible work is counted but no automatic waiting request is retained
- **AND** finalizing that inquiry does not itself replay the missed decision.

#### Scenario: Main starts while an inquiry is outstanding
- **WHEN** main takes another ordinary turn during active reflection and the private inquiry subsequently fails
- **THEN** no automatic decision waits for that failure, and cleanup launches no replacement.

#### Scenario: Child reaches its limit during abort hold
- **GIVEN** main was truly aborted and no fresh explicit user input or `/reflect` has arrived
- **WHEN** a participating child finishes a valid turn reaching the all-loop limit
- **THEN** no new reflection is submitted or retained for later dispatch
- **AND** the hold does not stop the child's ordinary work.

#### Scenario: Cooldown consumes a threshold event
- **GIVEN** a completed main loop brings counters above a limit while cooldown still applies
- **WHEN** the next eligible main start observes that limit under cooldown
- **THEN** the reminder window resets at the start without an inquiry, not at the preceding end
- **AND** later timer or settlement events do not resurrect that decision.

#### Scenario: A reset precedes the next decision
- **GIVEN** an earlier display sample was over a limit but no inquiry was submitted
- **WHEN** a real user message resets the cycle before the next automatic decision
- **THEN** the next decision uses the new cycle rather than stale reasons or samples.

#### Scenario: The loop window ends first
- **GIVEN** the time deadline has not passed and the loop budget is N
- **WHEN** an eligible boundary observes N completed eligible loops since the paired completion
- **THEN** cooldown still blocks it
- **AND** cooldown does not block a fresh eligible decision observing N+1 such loops even if time remains.

#### Scenario: The deadline ends cooldown first
- **GIVEN** a recorded reflection completion and an effective task limit of 20 minutes
- **WHEN** 30 minutes have elapsed since the recorded completion, including idle time
- **THEN** cooldown no longer blocks a fresh eligible decision
- **AND** reaching the deadline itself neither submits an inquiry nor replays a suppressed event.

#### Scenario: An overridden task limit controls the deadline
- **GIVEN** the effective task limit is 15 minutes
- **WHEN** the watchdog computes the time deadline for a recorded completion
- **THEN** the deadline is 22 minutes and 30 seconds after completion, not 30 minutes after it.

#### Scenario: A historical completion has no usable timestamp
- **GIVEN** a paired completion lacks a usable timestamp on the selected branch
- **WHEN** an otherwise eligible automatic decision occurs
- **THEN** the existing inclusive loop condition applies without a synthetic deadline.

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Only fresh explicit interactive/RPC input or a new user-invoked `/reflect` SHALL release the abort hold after resetting the cycle; child completions, synthetic callbacks, timer ticks and ordinary work started by another extension SHALL NOT release it.
- **AND** A threshold event consumed by cooldown SHALL reset its reminder window without scheduling a deferred inquiry.
- **AND** Manual requests SHALL retain their explicit-user path and bypass automatic cooldown.
- **AND** Automatic cooldown SHALL use the latest reflection completion on the selected branch with a matching recorded result or legacy inquiry reply.
- **AND** The existing loop budget and ordinary-loop eligibility SHALL be preserved.
- **AND** With a loop budget of N, the loop condition SHALL remain active through the Nth eligible loop, inclusive, and clear at the N+1st.
- **AND** The time condition SHALL remain active until wall-clock time reaches the completion record's timestamp plus `1.5 ×` the effective task limit (`taskMinutes`).
- **AND** Idle time SHALL count toward expiry; task accounting resets SHALL NOT restart cooldown.
- **AND** Reloading or selecting a branch SHALL use its recorded completion time, not the reload or navigation time.
- **AND** An absent paired completion SHALL NOT impose cooldown.
- **AND** If the paired completion has no usable timestamp, its existing loop cooldown SHALL apply without a time bound.
- **AND** With a usable timestamp, cooldown SHALL suppress an otherwise eligible automatic reflection only while both the loop and time conditions are active.
- **AND** Either condition ending SHALL remove the cooldown restriction, without bypassing any other admission rule.
- **AND** Timer ticks, main completions, ordinary counter publications, ownership changes, reattachment and settlement SHALL NOT independently evaluate automatic thresholds or replay a previously blocked decision.
- **AND** A later ordinary main start or fresh eligible participating-child completion SHALL evaluate current conditions afresh.
- **AND** Dispatch reservation and cycle reset SHALL prevent simultaneous events or synchronous notifications from creating overlapping inquiries.

### Requirement: Automatic reflection runs privately without blocking ordinary work
A qualifying ordinary main start or fresh participating-child completion SHALL admit one background operation from a frozen trigger-time source without blocking, aborting, or patching parent work. Ordinary turns SHALL keep counting, and private work SHALL NOT latch another automatic request. Only a current valid durable result SHALL cause feedback: steering on busy Pi, ordered follow-up on busy OMP, or one idle wake. Any other outcome SHALL add no main message, request, or replacement inquiry.

#### Scenario: Admission does not reorder native work
- **WHEN** a qualifying boundary admits a private inquiry
- **THEN** admission writes no inquiry or wake marker, does not wait for settlement, and leaves parent generation, tool batches, and queued messages in native order
- **AND** later feedback keeps earlier native work ahead of it, with no inquiry-slot ordering guarantee

#### Scenario: A final answer reaches the limit
- **GIVEN** no independent child trigger or already admitted result
- **WHEN** a final valid ordinary main answer reaches a limit and the agent settles with no next turn
- **THEN** there is no automatic evaluation, reminder reset, private inquiry or parent request, even after time passes.

#### Scenario: Child threshold arrives while main tools run
- **WHEN** a participating child's completion crosses a threshold during main tool execution
- **THEN** main source is frozen at its latest replayable anchor and private work begins independently
- **AND** the whole ordinary tool batch proceeds without reflection waiting or interruption.

#### Scenario: Parent keeps progressing before private completion
- **WHEN** main produces ordinary responses while its private inquiry is still working
- **THEN** those responses keep counting as ordinary work
- **AND** no additional automatic inquiry is queued or started from private activity.

#### Scenario: Successful result arrives during a later parent turn
- **WHEN** current result/completion records become durable while main is busy
- **THEN** feedback follows the host's busy delivery rules after earlier queued messages
- **AND** no private correction or acknowledgement request is sent to main.

#### Scenario: A previously admitted result arrives after the final answer
- **WHEN** a valid `NO_ISSUE` or `ROUTE_CORRECTION` and its completion marker become durable while main is idle
- **THEN** one completion hook and one ordinary continuation follow without waiting for another user prompt
- **AND** no duplicate delivery or new inquiry is caused by finalization itself.

### Requirement: Stale outcomes cannot retrigger by themselves
Automatic admission SHALL preserve its existing reminder-boundary record/reset. Stale cleanup SHALL not roll it back, reset later ordinary work, add cooldown/report records, reevaluate thresholds or launch replacements. Fresh explicit takeover retains the full-cycle reset. Later automatic admission SHALL require an eligible ordinary main start or fresh participating-child completion meeting current thresholds under existing cooldown rules.

#### Scenario: Active user makes a result stale
- **WHEN** a new non-owned user message invalidates the captured source
- **THEN** the private result is dropped without completion, hook or continuation
- **AND** repeated stale callbacks launch zero new children.

#### Scenario: Later ordinary work reaches a threshold again
- **GIVEN** stale cleanup has completed without rollback of admission's reset
- **WHEN** a later main start or fresh participating-child completion meets a configured limit
- **THEN** current main may admit one new inquiry if cooldown and ownership permit.

#### Scenario: Already submitted feedback survives later abort
- **GIVEN** a valid result was completed and its ordinary feedback was submitted before abort
- **WHEN** retained native feedback later delivers
- **THEN** historical completion is not undone or republished
- **AND** no zero-residual-request or native-slot-retraction guarantee is added.

### Requirement: Main starts and participating child completions are distinct automatic decision boundaries
Only the current main SHALL decide automatic reflection. Its own ordinary work SHALL be evaluated only at a real `turn_start`, including the next turn after tools. A main `turn_end` SHALL count one persisted reply and its complete tool batch and SHALL NOT evaluate, reserve, reset a reminder, queue, or start an inquiry. With no next main start, the watchdog SHALL NOT manufacture a turn or an inquiry. A fresh accepted participating-child completion SHALL still decide immediately.

#### Scenario: Root limit is reached before the next display refresh
- **GIVEN** the root limit is 60 and the accepted count is 59
- **WHEN** a fresh valid main tool turn closes at 60 before the next UI refresh
- **THEN** accounting records 60 without deciding, reserving or resetting
- **WHEN** the next ordinary main turn starts without new user input or a blocker
- **THEN** one private inquiry uses the current authorized total of 60 completed loops and the closed tool batch, not a display sample, the turn about to run, 59, or 61

#### Scenario: No later main start means no manufactured inquiry
- **WHEN** a valid final main answer reaches a limit and the run ends
- **THEN** that completion counts once and does not evaluate, and the watchdog does not manufacture a turn or an inquiry

#### Scenario: Authenticated remote completion while main is busy
- **GIVEN** main is busy and a live authenticated remote child is in the current scope
- **WHEN** that child's fresh accepted completion reaches a limit
- **THEN** main admits one inquiry from its latest replayable source without waiting for the open batch
- **AND** a child start, replay, sync baseline, duplicate, failed or excluded completion, or private turn does not admit one

#### Scenario: Multiple conditions are true
- **WHEN** a main start observes root, all-loop and task-time limits together
- **THEN** one eligible background inquiry records all applicable reasons and consumes the reminder window once.

#### Scenario: Child completion wakes an idle main
- **GIVEN** idle main has no abort hold and a participating child is working
- **WHEN** its accepted fresh completion reaches the all-loop threshold
- **THEN** main starts a background private inquiry without another user turn or parent request
- **AND** ordinary child work is not aborted or required to become idle.

#### Scenario: Duplicate or replayed child completion
- **WHEN** a completion is duplicated or historical counters replay
- **THEN** no duplicate inquiry is started
- **AND** a genuinely new valid child completion may evaluate current counters.

#### Scenario: The assistant failed rather than completing an ordinary loop
- **WHEN** an assistant ends with error, abort, excluded outcome or owned inquiry identity
- **THEN** it adds no ordinary loop and authorizes no automatic reflection.

#### Scenario: Only the main owner starts the main decision path
- **WHEN** a participating child begins a turn, a private inquiry runs, or an obsolete main attachment reports a start
- **THEN** none performs the current main's automatic check.

#### Scenario: A child completion overlaps a main start
- **WHEN** a fresh child completion and a main start observe the same eligible reminder window
- **THEN** at most one inquiry is admitted and that window is consumed only once.
