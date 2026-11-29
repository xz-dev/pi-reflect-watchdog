## ADDED Requirements

### Requirement: OMP selects a private SDK child for the shared inquiry
On supported OMP sessions, each child created by the shared private execution contract SHALL be a private, in-process OMP SDK child. The Pi version floor and existing Pi private runtime apply to Pi, not to OMP. The OMP adapter SHALL preserve the shared contract's selected provider/model/thinking, full effective context, result validation, currentness and publication rules. It SHALL NOT start a public task worker, an advisor or a headless fallback, or define additional retry attempts.

#### Scenario: An OMP file-backed inquiry finishes
- **WHEN** a qualified OMP parent admits reflection and its isolated SDK child writes a valid result to the designated file
- **THEN** only the shared validator and existing currentness and durable publication checks can authorize feedback; child prose, stdout and inherited assistant entries cannot

### Requirement: OMP private forks never retarget the parent
From admission to cleanup, private execution SHALL leave the live parent's session identity, storage destination and branch navigation untouched. The distinct child SHALL see the effective ancestry through the captured replayable anchor but not later ordinary parent appends. Its private prompts, tool traffic, corrections and unaccepted output SHALL remain outside the parent's branch, UI and provider context. The same isolation SHALL hold on setup failure, cancellation and disposal. Parent or unrelated agent work SHALL NOT wait for the private model or be aborted on its behalf.

#### Scenario: Parent and child append independently
- **GIVEN** a main session with a replayable anchor and an inquiry admitted at that anchor
- **WHEN** the parent adds an ordinary entry after capture and the child adds a private entry during the inquiry
- **THEN** the parent retains its original ID and file, advances on its own branch and contains neither the private entry nor a navigation to the child's leaf
- **AND** the child has a distinct ID and file, includes the frozen prefix and does not inherit the post-anchor parent entry

#### Scenario: Fork fails after a private child file is allocated
- **WHEN** provider setup fails or the owner revokes authority before the first private result
- **THEN** the parent can append its next ordinary reply to the original session without repair, and no private result, hook or continuation is published

### Requirement: OMP private tools cannot escape the evidence profile
The OMP child SHALL be restricted to the existing read-only evidence profile and a guarded write to the single designated result file. Same-child corrections SHALL share the existing ten executed-helper allowance. Public tools, nested agents, shell execution, ambient extensions and general filesystem writes SHALL NOT become available through SDK defaults. A child that cannot be constrained SHALL NOT receive an inquiry prompt.

#### Scenario: Child requests a disallowed action
- **WHEN** a private response attempts a write outside the designated result file, a shell command or a nested task
- **THEN** that action has no effect, grants no result authority, and cannot expand the child's available tools

#### Scenario: Child corrects its result at the evidence limit
- **WHEN** the child has exhausted ten evidence calls and a same-child result correction is authorized
- **THEN** no further evidence helper executes, but the designated result write remains available under the existing correction limit
