# omp-host-support Specification

## Purpose

Make the existing reflection watchdog available in OMP without changing what counts as work, when reflection can start, or what a private result can publish to the parent.

## Requirements

### Requirement: One package selects one host
The same distributable SHALL load exactly one watchdog on Pi or OMP without installing or starting the other CLI, requiring public subagent tooling, or upgrading either host. OMP support SHALL cover versions 19.2.1 and 19.3.0 with the stock local file-backed session store. Pi's existing version floor, configuration locations, command names and stored entries SHALL remain compatible.

#### Scenario: Installed package loads under OMP
- **WHEN** a supported stock OMP version discovers the installed package in a clean profile without a Pi CLI
- **THEN** it registers `/reflect` and `/cancel-reflect` once without an upstream Pi TUI import error or a second watchdog attachment

#### Scenario: Existing Pi install resumes a session
- **WHEN** Pi loads the same package with existing watchdog configuration and a branch containing reflection history
- **THEN** the commands, counters, stored reports and private execution work without OMP installed or a data migration

### Requirement: Configuration and presentation belong to the active host
On OMP, the watchdog SHALL merge built-ins, the active OMP agent directory's `pi-reflect-watchdog.json`, then the project `.omp/pi-reflect-watchdog.json` if the host reports project trust. It SHALL NOT read Pi's global or project configuration as a fallback. Command behavior, withdrawal of plugin-pending requests, idle Escape takeover, and the privacy and placement rules of `watchdog-background-status` SHALL be preserved using the host's supported surfaces.

#### Scenario: Project and global settings differ
- **WHEN** a trusted OMP project overrides one limit and another limit exists only in the active OMP profile
- **THEN** the project value wins for the first limit and the profile value for the second, irrespective of `.pi` settings
- **AND** if trust is unavailable or denied, no project override is applied

#### Scenario: A request waits behind a running reflection
- **WHEN** a second manual request is pending and the user withdraws it with `/cancel-reflect` or its enabled effective shortcut
- **THEN** only that pending request is withdrawn and the existing private operation continues
- **AND** the TUI's single below-editor row or RPC's plain status exposes no private prompt, result path or tool arguments

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** RPC status SHALL be plain text; hosts without a TUI SHALL NOT require a terminal widget.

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

### Requirement: OMP preserves takeover and delivery authority
OMP SHALL preserve the existing explicit-input, native-abort hold, session navigation, stale-result and durable-publication rules. It SHALL NOT infer human authorization from a user-role message, reuse a result after scope revocation or order a new parent turn just to start reflection.

#### Scenario: Navigation races a valid private write
- **WHEN** the user starts branch navigation before a private result is durably accepted, even if navigation is later cancelled
- **THEN** the old result cannot authorize a hook or feedback, and cancellation targets only its private child

#### Scenario: Abort followed by synthetic input
- **WHEN** main is truly aborted and later receives an extension-generated message while the hold is active
- **THEN** no automatic reflection starts and the hold remains until fresh explicit interactive/RPC input or a user-invoked `/reflect` resets the cycle

#### Scenario: Busy and idle parents receive accepted results
- **WHEN** an eligible manual or automatic result and completion marker have both been recorded on the current parent
- **THEN** exactly one completion hook and one ordinary continuation follow, with the existing trigger-specific report role; busy delivery respects queued work and idle delivery starts one ordinary request
- **AND** reopening the session or observing the same result twice sends neither again

#### Scenario: OMP busy follow-up publication
- **WHEN** the parent is busy
- **THEN** feedback is queued after earlier follow-up work so the parent's running or already-started tool batch finishes unaltered, rather than interrupting an interruptible wait or overtaking an earlier message
- **AND** feedback may be delivered later than the next tool boundary for that reason
