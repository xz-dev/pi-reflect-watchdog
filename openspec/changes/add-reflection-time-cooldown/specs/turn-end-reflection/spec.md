## MODIFIED Requirements

### Requirement: Ineligible decisions do not become deferred automatic intent

The watchdog SHALL retain at most one outstanding inquiry, including its submitted, executing, and correcting states. A completion observed while an inquiry is outstanding or a native-abort hold applies SHALL NOT queue or latch another automatic reflection. Only fresh explicit interactive/RPC input or a new user-invoked `/reflect` SHALL release the abort hold after resetting the cycle; child completions, synthetic callbacks, timer ticks, and ordinary work started by another extension SHALL NOT release it. A threshold event consumed by cooldown SHALL reset its reminder window as in the existing contract, without scheduling a deferred inquiry. Manual requests SHALL retain their explicit-user path and SHALL bypass automatic cooldown.

Automatic cooldown SHALL use the latest reflection completion on the selected branch with a matching recorded result or legacy inquiry reply. The existing loop budget and ordinary-loop eligibility SHALL be preserved. With a loop budget of N, the loop condition SHALL remain active through the Nth eligible loop, inclusive, and clear at the N+1st. This inclusive boundary is intentional.

The time condition SHALL remain active until wall-clock time reaches the completion record's timestamp plus `1.5 ×` the effective task limit (`taskMinutes`). Idle time SHALL count toward expiry; task accounting resets SHALL NOT restart cooldown. Reloading or selecting a branch SHALL use its recorded completion time, not the reload or navigation time. An absent paired completion SHALL NOT impose cooldown. If the paired completion has no usable timestamp, its existing loop cooldown SHALL apply without a time bound.

With a usable timestamp, cooldown SHALL suppress an otherwise eligible automatic reflection only while both the loop and time conditions are active. Either condition ending SHALL remove the cooldown restriction, without bypassing any other admission rule.

Timer ticks, counter publications without a live completion, ownership changes, reattachment, and settlement SHALL NOT independently evaluate automatic thresholds or replay a previously blocked decision. A later valid ordinary completion SHALL evaluate current conditions afresh. Dispatch reservation and cycle reset SHALL prevent simultaneous child completions or synchronous notifications from creating overlapping inquiries.

#### Scenario: Time crosses the limit during a long-running turn
- **WHEN** the one-second clock crosses its time limit while the current ordinary turn is still running
- **THEN** the display advances but no inquiry is submitted or latched
- **AND** the threshold is evaluated when a valid ordinary turn actually finishes

#### Scenario: A child finishes while reflection is active
- **WHEN** a child completion reaches a limit while an inquiry is outstanding
- **THEN** its eligible work is counted but no automatic waiting request is retained
- **AND** finalizing that inquiry does not itself replay the missed decision

#### Scenario: Child reaches its limit during abort hold
- **GIVEN** the main was truly aborted and no fresh explicit user input or `/reflect` has arrived
- **WHEN** a participating child finishes a valid turn reaching the all-loop limit
- **THEN** no new reflection is submitted or retained for later dispatch
- **AND** the hold does not stop the child's ordinary work

#### Scenario: Cooldown consumes a threshold event
- **GIVEN** a new valid turn ends above a limit while automatic cooldown still applies
- **WHEN** the decision is evaluated
- **THEN** its reminder window resets without an inquiry
- **AND** later timer or settlement events do not resurrect that decision

#### Scenario: A reset precedes the next decision
- **GIVEN** an earlier display sample was over a limit but no inquiry was submitted
- **WHEN** a real user message resets the cycle before the next valid completion
- **THEN** the next decision uses the new cycle rather than stale reasons or samples

#### Scenario: The loop window ends first
- **GIVEN** the time deadline has not passed and the loop budget is N
- **WHEN** the watchdog evaluates an otherwise eligible automatic reflection at the Nth eligible loop
- **THEN** cooldown still blocks it
- **AND** cooldown does not block a fresh eligible decision at the N+1st loop even if time remains

#### Scenario: The deadline ends cooldown first
- **GIVEN** a recorded reflection completion and an effective task limit of 20 minutes
- **AND** the loop condition is still active
- **WHEN** 30 minutes have elapsed since the recorded completion, including idle time
- **THEN** cooldown no longer blocks a fresh eligible decision
- **AND** reaching the deadline itself neither submits an inquiry nor replays a suppressed event

#### Scenario: An overridden task limit controls the deadline
- **GIVEN** the effective task limit is 15 minutes
- **WHEN** the watchdog computes the time deadline for a recorded completion
- **THEN** the deadline is 22 minutes and 30 seconds after the completion, not 30 minutes after it

#### Scenario: A historical completion has no usable timestamp
- **GIVEN** a paired completion on the selected branch has no usable timestamp
- **WHEN** an otherwise eligible automatic reflection is evaluated
- **THEN** it remains subject to the existing inclusive loop condition, with no synthetic deadline
