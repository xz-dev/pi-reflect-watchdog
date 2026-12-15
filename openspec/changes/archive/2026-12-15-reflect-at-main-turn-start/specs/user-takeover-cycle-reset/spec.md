## MODIFIED Requirements

### Requirement: Real user message starts a fresh cycle

When current main processes a real user message, it SHALL reset active time, active loops, task time, root loops, and all loops before threshold evaluation. After an abort, only a new explicit user message or `/reflect` SHALL release the hold. A user-role message alone SHALL NOT prove explicit input. Reset or release alone SHALL NOT trigger reflection. Only a later main `turn_start` on that fresh cycle, or a fresh child completion, SHALL decide.

#### Scenario: Non-explicit input cannot release the hold
- **WHEN** a synthetic wake, extension-generated message, or background completion callback arrives while an abort hold is active
- **THEN** it does not restore reflection eligibility or advance a re-entry marker
- **AND** provenance is checked before any re-entry marker, and the full-cycle reset completes before the hold is released

#### Scenario: The prompt message may arrive after the start
- **WHEN** explicit takeover has reset the cycle and the host delivers that prompt after `turn_start`
- **THEN** the start uses the fresh cycle rather than the previous counters

#### Scenario: Ordinary user message resets counters
- **GIVEN** the current main attachment has nonzero active/task/root/all counters
- **WHEN** a real user message starts ordinary conversation
- **THEN** active time, active loops, task time, root loops, and all loops become zero
- **AND** subsequent automatic reflection thresholds evaluate from the fresh cycle.

#### Scenario: Plugin-owned message does not reset counters
- **GIVEN** a reflection inquiry, fold, continuation, assistant message, or custom message is active
- **WHEN** its corresponding message lifecycle event is observed
- **THEN** that event does not reset the user activity cycle or authorize post-abort re-entry.

#### Scenario: Non-main attachment ignores user message
- **GIVEN** this attachment is not the current main
- **WHEN** it observes user input or a user message
- **THEN** it does not reset or re-enable the main attachment's reflection cycle.

#### Scenario: New explicit input releases the abort hold
- **GIVEN** reflection is inhibited after a main-run abort
- **WHEN** the user submits a new ordinary message
- **THEN** the message is processed intact and exactly once through normal user-message delivery
- **AND** reflection eligibility resumes from a fresh accounting cycle, without reviving cancelled inquiries or queued requests.

#### Scenario: Explicit manual reflection releases the abort hold
- **GIVEN** reflection is inhibited after a main-run abort
- **WHEN** the user invokes `/reflect inspect the new approach`
- **THEN** a fresh manual reflection with that supplement is submitted under the existing immediate private admission rules
- **AND** automatic reflection eligibility is restored from a fresh cycle
- **AND** a later normally completed valid result retains the usual single ordinary continuation.

### Requirement: Takeover clears stale automatic intent only

For an ordinary real user message without a main-run abort, the cycle reset SHALL discard stale automatic threshold state while preserving queued manual requests and normal active-reflection handling. A confirmed main-run abort SHALL instead cancel outstanding reflection authority, staged but uncommitted results, any residual automatic intent, and every manual request still pending in plugin custody. That preservation rule SHALL NOT override abort cancellation.

#### Scenario: Cancellation does not touch unrelated work
- **WHEN** cancellation revokes an owned inquiry, correction, or not-yet-consumed continuation
- **THEN** delayed events cannot publish, spend a fresh cycle's budget, re-hold fresh work, or authorize a new submission
- **AND** cleanup does not delete, rewrite, replay, or reorder unrelated messages, cancel independent agents, or undo completed tool effects
- **AND** host work already accepted before cancellation remains under the native-residue limit

#### Scenario: Pending automatic reflection is stale after takeover
- **GIVEN** the previous cycle's main reply reached a threshold without another main turn
- **WHEN** real user input resets the cycle before the next main start
- **THEN** no decision was stored at that completion and the old counters cannot cause a launch
- **AND** only a real ordinary main start or a fresh valid participating-child completion can evaluate the new cycle.

#### Scenario: Manual queue survives takeover
- **GIVEN** a manual `/reflect` request is queued in plugin custody
- **WHEN** ordinary user-message processing resets the cycle without an abort
- **THEN** the manual request remains queued under the existing dispatch rules.

#### Scenario: Active reflection still completes normally
- **GIVEN** an active reflection is not cancelled
- **WHEN** ordinary user-message processing resets accounting
- **THEN** that reset alone does not replace normal result, retry, persistence, or continuation handling.

#### Scenario: Abort cancels the manual waiting slot
- **GIVEN** a manual `/reflect` request waits behind an outstanding inquiry
- **WHEN** a main-run abort is confirmed
- **THEN** the waiting request and its queued indication are discarded
- **AND** explicit re-entry does not resurrect it.

#### Scenario: Submitted inquiry has not yet been consumed
- **GIVEN** a reflection inquiry was submitted to native steering but has not been consumed
- **WHEN** its ordinary main run is aborted
- **THEN** that inquiry loses its reflection authority and cannot authorize a new plugin retry, result, or completion hook
- **AND** later explicit user work does not consume it as a live reflection request
- **AND** its already-submitted native slot may still cause an additional ordinary request under the native-residue limit.

#### Scenario: Late cancelled result arrives after re-entry
- **GIVEN** an inquiry was cancelled by abort and the user has since started a fresh cycle
- **WHEN** an old result, tool completion, or repeated settlement arrives
- **THEN** it cannot complete the cancelled reflection or change the fresh cycle's reflection authority
- **AND** it cannot re-hold the fresh cycle or change its attempt or lookup budget.

#### Scenario: User input is submitted while abort settles
- **GIVEN** a main-run abort is being processed
- **WHEN** the user submits a new message with text and images
- **THEN** cancellation of old owned work neither drops nor duplicates that input
- **AND** the new explicit input can start the fresh cycle without accepting old reflection callbacks.
