## MODIFIED Requirements

### Requirement: Reflection uses the shared private execution contract
Each logical reflection SHALL hold one slot and may use up to three sequential whole attempts through `pi-extension-utils/private-inquiry`: one initial attempt and at most two immediate replacements. An attempt that reaches fork SHALL use its own child and result location; a replacement SHALL start only after prior cleanup. All attempts SHALL inherit the captured parent's selected provider/model/thinking and full effective context under native compaction/exclusions and legacy folding.

#### Scenario: Selected model differs from default
- **WHEN** reflection is admitted from a non-default model/thinking selection
- **THEN** each child uses that captured selection and leaves main selection unchanged

#### Scenario: Full fork is unavailable
- **WHEN** no qualified source supports a full effective fork during any allowed attempt
- **THEN** no format attempt, fallback, main message or parent request occurs

#### Scenario: Winning replacement recovers the same operation
- **WHEN** an initial whole attempt fails, a replacement succeeds, and the original reflection is still current
- **THEN** the winning child supplies its own session and whole-attempt provenance under the same reflection identity
- **AND** one durable result and completion marker, one hook and one continuation are issued, without another admission.

#### Scenario: Revocation during cleanup
- **WHEN** an earlier attempt is draining at the time a reflection is cancelled or becomes stale
- **THEN** no successor starts and neither child events nor an obsolete result can authorize publication.

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** No alternate model or fresh/pruned conversation SHALL replace an unavailable fork.
- **AND** Runtime setup errors, typed execution failures, exhausted result correction and unexpected inquiry throws SHALL be eligible before publication, without classification by error text.
- **AND** Accepted decisions, abort, staleness and cancellation SHALL stop replacement.
- **AND** Reflect SHALL require Pi>=1.3.0 without upgrading global Pi.

### Requirement: Trigger-time source capture precedes non-blocking execution
Admission SHALL freeze native session/owner/cycle identity, active ancestry, selected execution state and source anchor before asynchronous child setup. The anchor SHALL be the latest replayable persisted entry at trigger time. An open assistant tool batch SHALL be excluded while full ancestry to the anchor is retained. Capture SHALL not wait for parent settlement/tool completion, observe later parent work, or fabricate a fresh context.

#### Scenario: Trigger during parent generation
- **WHEN** a manual or participating-child trigger is admitted while main is generating
- **THEN** the qualified source is frozen and the child starts in the background
- **AND** parent can finish its response and continue ordinary work without waiting for the child

#### Scenario: Trigger during an open multi-tool batch
- **WHEN** some tools of the current assistant batch have not finished
- **THEN** capture uses the latest replayable persisted anchor before that open batch with full preceding ancestry
- **AND** no parent tool is cancelled, skipped or awaited by reflection admission

#### Scenario: Child setup runs after parent progress
- **WHEN** main appends more ordinary work after admission but before child creation finishes
- **THEN** the child still receives the frozen trigger-time source, not the later leaf

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** The inquiry SHALL reserve no native steering slot and send no main scheduling/wake message.
- **AND** Parent work SHALL continue normally while the private child runs.

### Requirement: Source currentness tolerates ordinary progress but rejects takeover
A candidate SHALL remain associated with its captured point. Same-ancestry ordinary assistant/tool appends, native compaction and owned context-excluded metadata SHALL not alone make it stale. Reflect SHALL revoke authority on owner/session/cycle replacement, branch-navigation intent/change, source anchor leaving active ancestry, owning abort/shutdown, fresh interactive/RPC input, or a newly queued/delivered non-owned main user message after capture.

#### Scenario: Parent makes ordinary progress
- **WHEN** main finishes another ordinary tool/assistant turn on the captured ancestry without takeover
- **THEN** the captured-source reflection remains eligible and that ordinary work keeps counting

#### Scenario: Already queued user input arrives
- **WHEN** a non-owned main user message is delivered after capture, including input queued earlier
- **THEN** the old result becomes stale, exact-child cancellation starts immediately, and no feedback can publish
- **AND** role alone does not release an abort hold

#### Scenario: Branch changes while child works
- **WHEN** successful navigation replaces the active branch even if it shares older ancestry
- **THEN** the old operation loses authority and late child events remain inert

#### Scenario: Revocation interrupts provider and helper work
- **WHEN** new non-owned input is queued while the private provider is streaming or a private helper is running
- **THEN** the owning operation signal is aborted immediately and the exact child settles as aborted
- **AND** no subsequent private provider request, correction, accepted file or parent feedback is authorized
- **AND** unrelated parent work proceeds normally

#### Scenario: Source mutation has no public observation
- **WHEN** external code silently changes source ancestry without a public event
- **THEN** the next lifecycle/session observation or currentness checkpoint cancels the operation
- **AND** no guarantee of detecting an unobservable mutation before that observation is claimed

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** User-role invalidation SHALL not release the abort hold or assert human authorization.
- **AND** Currentness SHALL be checked before correction and before durable publication; shared terminal acceptance SHALL also use the supplied guard.
- **AND** These checks SHALL be backstops: every observed revocation SHALL synchronously retire authority and immediately signal exact-child provider/helper cancellation rather than waiting for stale completion.

### Requirement: Only a current durable result authorizes feedback
Reflect SHALL durably record its existing result and completion marker before one hook and exactly one ordinary continuation. Existing report body, automatic-assistant/manual-user feedback roles and separate two-line continuation signal SHALL remain unchanged. A valid durable result SHALL be steered promptly when main is busy, or delivered with turn triggering when idle. Failed, missing, cancelled or stale outcomes SHALL inject nothing and create no parent request.

#### Scenario: Result completes while parent is busy
- **WHEN** a current valid result and completion marker are durable
- **THEN** feedback is queued through native steering after earlier messages and delivered at the next eligible assistant/tool boundary
- **AND** current generation and the whole tool batch finish normally

#### Scenario: Result completes while parent is idle
- **WHEN** the same durable completion occurs on idle main
- **THEN** feedback starts exactly one ordinary request without another user message

#### Scenario: Private operation has no accepted result
- **WHEN** execution fails, exhausts invalid results, is cancelled or becomes stale
- **THEN** no main message, completion hook or parent request is created

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Recovery SHALL restore history only; temporary files SHALL never be restart authority or receipts.

### Requirement: Cancellation remains exact and preserves abort hold
Owning main abort, directed private cancellation, source/ownership replacement and shutdown SHALL revoke authority before exact-child cancellation/drain. Aborted outcomes SHALL not become format correction. Existing abort reset, discarded plugin-pending requests and explicit-input release rules SHALL remain intact. `/cancel-reflect` SHALL withdraw only plugin-pending requests, not an active child. Cleanup SHALL not abort unrelated parent work.

#### Scenario: Cancellation races a staged result
- **WHEN** authority is revoked before both completion records are durable
- **THEN** staged content cannot produce correction, report, hook or continuation
- **AND** exact child work drains without cancelling unrelated main work

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Already-submitted successful feedback SHALL retain native residual-work limits, without new retraction guarantees.
