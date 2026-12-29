# reflection-private-execution Specification

## Purpose

Run reflection in a background private fork from a qualified trigger-time source; deliver only a current durable result without blocking or aborting parent work.

## Requirements

### Requirement: Reflection uses the shared private execution contract
Each logical reflection SHALL hold one slot and may use up to three sequential whole attempts through `pi-extension-utils/private-inquiry`: one initial attempt and at most two immediate replacements. An attempt that reaches fork SHALL use its own child and result location; a replacement SHALL start only after prior cleanup. All attempts SHALL inherit the captured parent's selected provider/model/thinking and full effective context under native compaction/exclusions and legacy folding.

#### Scenario: Selected model differs from default
- **WHEN** reflection is admitted from a non-default model/thinking selection
- **THEN** each child uses that captured selection and leaves main selection unchanged

#### Scenario: Full fork is unavailable
- **WHEN** no qualified source supports a full effective fork during any allowed attempt
- **THEN** no format attempt, fallback, main message or parent request occurs

#### Scenario: Fork exceeds a Node size limit
- **WHEN** `runtime.fork` fails with a Node size-limit error code on the error itself or in its `cause` chain
- **THEN** no replacement starts, even if attempts remain
- **AND** this includes the size code assigned by native session I/O to V8’s uncoded `RangeError: Invalid string length`, never ordinary message text alone
- **AND** if the reflection remains current and uncancelled, the attachment SHALL remember the session and fork anchor and issue one warning for the original failure with that attempt's verified absolute private JSONL path or the reason it is unavailable.

#### Scenario: Automatic trigger on a known oversized prefix
- **WHEN** the attachment remembers a size-limited fork's session and anchor and the active branch in that session contains the anchor
- **THEN** automatic triggers SHALL neither dispatch reflection nor reset the reminder window
- **AND** the guard SHALL NOT block manual `/reflect` or automatic triggers on unrelated branches
- **AND** a failure on another branch SHALL NOT lift the guard. A successful reflection decision SHALL clear the remembered anchors on its branch.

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
- **AND** Other runtime setup errors, typed execution failures, exhausted result correction and unexpected inquiry throws SHALL be eligible before publication, without classification by error text.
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

### Requirement: Private work is isolated from ordinary delivery and loops
Private prompts, corrections, helper calls/results, result path/raw file and thinking SHALL remain out of main visible/provider/summary context. Owned child turns SHALL not count as ordinary root/all/cooldown loops or trigger another reflection. Exact-child official working observations SHALL still contribute actual active time. Parent and unrelated child work, including Continue, SHALL remain visible under their own identities.

#### Scenario: Both watchdogs have work
- **WHEN** Reflect and Continue own separate operations while main progresses
- **THEN** their activity/cancellation identities remain distinct and parent ordinary loops are not suppressed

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

### Requirement: Stale cleanup preserves accounting without self-triggering
Automatic admission SHALL retain its reminder-boundary reset even if the child later becomes stale. Fresh explicit takeover SHALL retain the full-cycle reset. A stale drop SHALL NOT roll back admission, reset accrued parent work, add completion or cooldown records, latch intent, reevaluate thresholds, or launch a replacement. Only a later ordinary main turn start or a fresh valid participating-child completion that meets current thresholds and cooldown SHALL admit another automatic inquiry.

#### Scenario: Repeated stale completion callbacks
- **WHEN** a stale child settles repeatedly and no new qualifying automatic boundary occurs
- **THEN** zero new children, reports, hooks or parent requests are created
- **AND** counters and historical cooldown records remain unchanged by the drops.

#### Scenario: Main work completes after stale cleanup
- **WHEN** new main work brings counters to a threshold but the main loop ends without another start or a child trigger
- **THEN** cleanup and main completion do not evaluate the threshold or reserve another inquiry.

### Requirement: Cancellation remains exact and preserves abort hold
Owning main abort, directed private cancellation, source/ownership replacement and shutdown SHALL revoke authority before exact-child cancellation/drain. Aborted outcomes SHALL not become format correction. Existing abort reset, discarded plugin-pending requests and explicit-input release rules SHALL remain intact. `/cancel-reflect` SHALL withdraw only plugin-pending requests, not an active child. Cleanup SHALL not abort unrelated parent work.

#### Scenario: Cancellation races a staged result
- **WHEN** authority is revoked before both completion records are durable
- **THEN** staged content cannot produce correction, report, hook or continuation
- **AND** exact child work drains without cancelling unrelated main work

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Already-submitted successful feedback SHALL retain native residual-work limits, without new retraction guarantees.

### Requirement: OMP selects a private SDK child for the shared inquiry
On supported OMP sessions, each child created by the shared private execution contract SHALL be a private, in-process OMP SDK child. The Pi version floor and existing Pi private runtime apply to Pi, not to OMP. The OMP adapter SHALL preserve the shared contract's selected provider/model/thinking, full effective context, result validation, currentness and publication rules. It SHALL NOT start a public task worker, an advisor or a headless fallback, or define additional retry attempts.

#### Scenario: An OMP file-backed inquiry finishes
- **WHEN** a qualified OMP parent admits reflection and its isolated SDK child writes a valid result to the designated file
- **THEN** only the shared validator and existing currentness and durable publication checks can authorize feedback; child prose, stdout and inherited assistant entries cannot

### Requirement: OMP private forks never retarget the parent
From admission to cleanup, private execution SHALL leave the live parent's session identity, storage destination and branch navigation untouched. The distinct child SHALL see the effective ancestry through the captured replayable anchor but not later ordinary parent appends. Its private prompts, tool traffic, corrections and unaccepted output SHALL remain outside the parent's branch, UI and provider context. The same isolation SHALL hold on setup failure, cancellation and disposal.

#### Scenario: Parent and child append independently
- **GIVEN** a main session with a replayable anchor and an inquiry admitted at that anchor
- **WHEN** the parent adds an ordinary entry after capture and the child adds a private entry during the inquiry
- **THEN** the parent retains its original ID and file, advances on its own branch and contains neither the private entry nor a navigation to the child's leaf
- **AND** the child has a distinct ID and file, includes the frozen prefix and does not inherit the post-anchor parent entry

#### Scenario: Fork fails after a private child file is allocated
- **WHEN** provider setup fails or the owner revokes authority before the first private result
- **THEN** the parent can append its next ordinary reply to the original session without repair, and no private result, hook or continuation is published

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Parent or unrelated agent work SHALL NOT wait for the private model or be aborted on its behalf.

### Requirement: OMP private tools cannot escape the evidence profile
The OMP child SHALL be restricted to the existing read-only evidence profile and a guarded write to the single designated result file. Same-child corrections SHALL share the existing ten executed-helper allowance. Public tools, nested agents, shell execution, ambient extensions and general filesystem writes SHALL NOT become available through SDK defaults. A child that cannot be constrained SHALL NOT receive an inquiry prompt.

#### Scenario: Child requests a disallowed action
- **WHEN** a private response attempts a write outside the designated result file, a shell command or a nested task
- **THEN** that action has no effect, grants no result authority, and cannot expand the child's available tools.

#### Scenario: Child corrects its result at the evidence limit
- **WHEN** the child uses its tenth evidence call without submitting a result
- **THEN** the next request explicitly instructs it to write the result now using the collected evidence
- **AND** only the designated result write is offered; no further evidence helper executes.

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Both OMP and Pi SHALL settle the last admitted helper batch before prompting for a result-only response in the current child.
