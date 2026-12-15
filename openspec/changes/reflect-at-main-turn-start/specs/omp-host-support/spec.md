## MODIFIED Requirements

### Requirement: OMP contributes only qualified live completions
On OMP the watchdog SHALL apply `turn-end-reflection` plus existing branch, cooldown, and active-time rules. A completion SHALL be one unique persisted assistant entry and, for tools, its complete results; replays, retries, failures, private turns, and idle or timer notices SHALL NOT count. Main completion SHALL only account. Admission SHALL occur only at a real ordinary main `turn_start`. A child's completion SHALL decide immediately and SHALL add all loops, not root loops.

#### Scenario: One response dispatches two tools
- **WHEN** the first result is recorded but the second is outstanding
- **THEN** that response adds no loop and admits no reflection yet
- **WHEN** the second result is recorded and the main reply is uniquely identified, even if completion is reported twice
- **THEN** one loop is accepted but the main completion neither evaluates nor submits reflection
- **WHEN** the next main turn starts with the applicable threshold met and no blocker
- **THEN** one private reflection starts with the complete batch in its replayable source.

#### Scenario: Private working time is not a loop or a start
- **WHEN** an owned private child is officially working, or an idle probe runs
- **THEN** that time counts toward aggregate time only, not ordinary loops, and the probe does not admit reflection

#### Scenario: Final reply without another main start
- **WHEN** a valid final main reply brings the accepted count to the limit and only termination and idle observations follow
- **THEN** the count advances once, with no main-originated automatic check or inquiry.

#### Scenario: Identical text is not an identity
- **WHEN** two distinct persisted ordinary replies contain the same text and each completes live
- **THEN** each distinct entry counts once; an ambiguous or replayed observation cannot be counted as a third reply.

#### Scenario: A participating child crosses the all-loop limit
- **WHEN** an authenticated ordinary child completion crosses the all-loop limit while main is idle and eligible
- **THEN** all loops increase once, root loops do not increase and only main admits the inquiry
- **AND** neither the private reply nor later idle or settlement observations can trigger it again.
