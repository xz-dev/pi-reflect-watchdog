## MODIFIED Requirements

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
