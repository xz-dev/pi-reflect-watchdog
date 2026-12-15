## MODIFIED Requirements

### Requirement: Existing lifecycle and compatibility remain intact
Existing result, report, correction, retry, exclusion, threshold, cooldown, ownership, hook, and reset contracts SHALL remain. Automatic decisions SHALL occur only on an ordinary main turn start or a fresh valid participating-child completion, without an abort hold or a latched request. Only a later eligible boundary meeting current limits SHALL launch another inquiry. A continuation SHALL require a current result and its completion marker.

#### Scenario: Result files keep the fixed contract
- **WHEN** a private result is written or an old session is read
- **THEN** the file still has five unique non-empty string fields `type`, `reason`, `done`, `current_step`, and `next_step`, and only `NO_ISSUE` or `ROUTE_CORRECTION`
- **AND** stored reports stay readable without migration, locators stay out of report text and hook payloads, free-text fields are not completion selectors, and historical function records stay read-only

#### Scenario: Private traffic and revocation stay isolated
- **WHEN** a private prompt, correction, helper call, or result is produced, or the user, branch, or owner changes
- **THEN** that private traffic never enters main ordinary or summary context, and the change synchronously revokes authority and aborts the exact child
- **AND** a checkpoint guard is only a backstop and does not permit stale work to finish

#### Scenario: Accounting cleanup and continuation gates stay
- **WHEN** admission, stale cleanup, resumption, or a later abort occurs
- **THEN** no main scheduling slot is created at admission, staged files alone authorize nothing, resumed ordinary work still counts, and cancelled events do not pollute new identities or budgets
- **AND** a later abort neither undoes nor republishes historical completed reports or hooks, while already-submitted successful feedback keeps its native residual-work limit
- **AND** reset-before-release and fresh explicit input remain, ordinary child observation is not stopped, and inquiry activity follows official aggregate working observations

#### Scenario: No new result type or loop class
- **WHEN** this change is applied
- **THEN** no task-completion type, Continue-style second semantic inquiry, new user option, or changed ordinary-loop classification is introduced

#### Scenario: Completion and subsequent reflection
- **WHEN** a valid private reflection is durably completed and another occurs later
- **THEN** private exchanges remain absent from main context, historical reports remain readable and the hook retains its payload
- **AND** the later prompt can use the report as fallible analysis without a new report version.

#### Scenario: No-issue completion does not retrigger reflection during cooldown
- **GIVEN** thresholds were reached while reflection was outstanding
- **WHEN** a valid non-cancelled `NO_ISSUE` completes durably
- **THEN** one ordinary continuation is initiated
- **AND** finalization does not replay a stored threshold decision
- **AND** the next ordinary main start or fresh valid participating-child completion evaluates current cooldown and counters.

#### Scenario: Repeated finalization does not duplicate the handoff
- **GIVEN** a valid result already completed durably
- **WHEN** another settlement arrives without a new result
- **THEN** no second continuation, completion record or hook is created.

#### Scenario: No issue or invalid XML
- **WHEN** a non-aborted terminal attempt writes a valid `NO_ISSUE` file or prints legacy XML instead of writing its file
- **THEN** only the durably completed valid file authorizes one ordinary continuation; XML follows correction without continuation
- **AND** correction retains three terminal attempts and one shared ten-helper allowance.

#### Scenario: A run ends without a valid decision
- **WHEN** validation exhausts or private execution authoritatively ends without a valid result
- **THEN** no new plugin continuation or hook is authorized
- **AND** non-aborted format failure retains bounded warning/cleanup
- **AND** native abort remains cancellation without invalid-response warning/reask or unrelated main cleanup.

#### Scenario: User takeover restarts threshold accounting
- **GIVEN** current thresholds are near or above limits
- **WHEN** fresh explicit user input qualifies under existing takeover rules
- **THEN** the full cycle resets before the next automatic decision
- **AND** reset invalidates and immediately cancels the old private inquiry without clearing unrelated native work.

#### Scenario: Native residual work cannot revive a cancelled reflection
- **GIVEN** feedback from a durably completed reflection was submitted before a later abort
- **WHEN** native feedback work occurs after re-entry
- **THEN** it restores no private execution or result authority and republishes no hook
- **AND** no zero-cost/request/effect guarantee is added for that already-submitted successful feedback.
