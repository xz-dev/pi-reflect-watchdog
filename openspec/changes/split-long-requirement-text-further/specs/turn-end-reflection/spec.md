## MODIFIED Requirements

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
