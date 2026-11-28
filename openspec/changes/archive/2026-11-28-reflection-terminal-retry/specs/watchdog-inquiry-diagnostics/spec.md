## MODIFIED Requirements

### Requirement: Reflect exposes terminal execution and validation failure paths once
Reflect SHALL explicitly notify the user if the current logical reflection fails after its final whole attempt ends in execution failure or exhausted invalid results. The operation SHALL emit at most one human-only retention/path notice, combined with its terminal warning, with Reflect identity, the host-owned failure summary, the last available error preview and the full copyable absolute session path verified for the final attempt. Setup failures SHALL use the same preview behavior. When the final attempt has no session or its retention cannot be verified, the notice SHALL state that evidence is unavailable with a bounded safe reason. It SHALL NOT invent a path, substitute the parent or a prior child, claim an unverified file was saved or replace the original failure with an evidence error. Recovery SHALL NOT produce a terminal notice.

#### Scenario: Shared inquiry returns an execution failure
- **WHEN** a current reflection exhausts whole retries and its last execution failure has an accessible private session JSONL and provider error
- **THEN** one terminal human notice identifies Reflect, the existing failure summary, the final error preview and the exact file's full absolute path
- **AND** the failure is not silently omitted because it is not an exhausted invalid-result failure

#### Scenario: Reflection cannot create a private session
- **WHEN** setup in the final attempt fails before a private JSONL is created
- **THEN** the notice reports the final error preview when available and that no private session was created
- **AND** it contains no invented or earlier saved-session location

#### Scenario: Private session availability cannot be verified
- **WHEN** the final attempt's private session file is missing, unreadable or not confirmable as the retained regular session file at notification preparation
- **THEN** the notice preserves the original failure summary and error preview while reporting evidence unavailable
- **AND** an evidence-check error does not replace the final error or claim that a diagnostic session was successfully retained

#### Scenario: Result corrections are exhausted
- **WHEN** the final whole attempt exhausts its allowed invalid-result answers
- **THEN** the one terminal warning includes the last validation error preview and final session evidence information
- **AND** it does not concatenate earlier validation errors or emit a second terminal notice
