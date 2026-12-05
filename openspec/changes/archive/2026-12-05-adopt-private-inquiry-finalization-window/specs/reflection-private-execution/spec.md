## MODIFIED Requirements

### Requirement: OMP private tools cannot escape the evidence profile
The OMP child SHALL be restricted to the existing read-only evidence profile and a guarded write to the single designated result file. Same-child corrections SHALL share the existing ten executed-helper allowance. Public tools, nested agents, shell execution, ambient extensions and general filesystem writes SHALL NOT become available through SDK defaults. A child that cannot be constrained SHALL NOT receive an inquiry prompt. Both OMP and Pi SHALL settle the last admitted helper batch before prompting for a result-only response in the current child.

#### Scenario: Child requests a disallowed action
- **WHEN** a private response attempts a write outside the designated result file, a shell command or a nested task
- **THEN** that action has no effect, grants no result authority, and cannot expand the child's available tools.

#### Scenario: Child corrects its result at the evidence limit
- **WHEN** the child uses its tenth evidence call without submitting a result
- **THEN** the next request explicitly instructs it to write the result now using the collected evidence
- **AND** only the designated result write is offered; no further evidence helper executes.
