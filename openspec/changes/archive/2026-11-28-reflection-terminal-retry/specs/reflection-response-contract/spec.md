## MODIFIED Requirements

### Requirement: Reask prompt states the same response shape
A correction after a normally completed invalid terminal result SHALL require the same five non-empty string fields and valid type in the designated JSON file. Initial and correction answers SHALL share at most three consumed terminal result attempts in each child. One ten-helper-call allowance SHALL span the entire logical reflection, including all whole attempts. Admitted helper-only responses SHALL not be classified as missing terminal results. Result writes SHALL spend no helper allowance and SHALL end without a post-write model acknowledgement. Correction instructions and safe diagnostics SHALL be in English.

Cancellation SHALL take precedence over correction. An aborted response, including a partial or malformed file, SHALL not cause a correction prompt, invalid-response warning or new ordinary continuation. A cancelled attempt's late completion SHALL not spend another attempt or a fresh inquiry's allowance. New corrections SHALL remain private rather than native main-session steering messages. Already-submitted successful feedback SHALL retain native residual-work limits; background admission itself SHALL create no scheduling/wake slot.

#### Scenario: Reask wording matches the initial contract
- **WHEN** a correction prompt is rendered for a non-cancelled inquiry
- **THEN** it requires a designated-file object with `type`, `reason`, `done`, `current_step` and `next_step`, with type `NO_ISSUE` or `ROUTE_CORRECTION`
- **AND** it repeats the unchanged shared helper-call constraint without requesting `ref`

#### Scenario: Invalid arguments are corrected
- **GIVEN** a current private reflection writes an invalid result object
- **WHEN** that terminal attempt settles normally and fewer than three answers have been used in that child
- **THEN** concrete validator feedback and correction remain in the same child without ordinary continuation or completion hook
- **AND** exhaustion cleans up that attempt without granting new helper calls

#### Scenario: Aborted partial result is not corrected
- **GIVEN** an initial or correction response contains no result write or leaves partial invalid JSON
- **WHEN** the response ends as aborted
- **THEN** the inquiry is cancelled without another response or invalid-result warning
- **AND** the authoritative aborted outcome is preserved

#### Scenario: Eight earlier lookups leave two
- **WHEN** the first child uses eight evidence calls and then fails
- **THEN** the replacement may execute at most two more evidence calls and may still `write` the result alone at zero.

### Requirement: Provider failures stay outside result correction
An assistant with `stopReason: "error"` SHALL remain a provider failure, not a missing or invalid file result. It SHALL add no ordinary/cooldown loop, terminal result attempt or helper execution charge merely by failing. Supported native retry eligibility, stop reason and error classification SHALL remain intact inside the private profile; failure classification SHALL not depend on error-text matching. Provider retries SHALL not become format correction or public/main-session fallback. Already executed helpers remain charged for their actual execution. Native retry behavior required here SHALL be proved on the supported host before cutover; ambient extensions SHALL not be loaded into the child to synthesize it.

#### Scenario: Native retry succeeds
- **GIVEN** a current private reflection receives repeated provider errors, including an error marked by `pi-retry`
- **WHEN** supported native retry produces a valid file result
- **THEN** that result is accepted in the same terminal attempt
- **AND** failures produce no correction prompt, reflection warning, result or hook of their own

#### Scenario: Native retries exhaust
- **GIVEN** a current private reflection receives only provider errors in one child
- **WHEN** supported native retries exhaust and execution authoritatively settles
- **THEN** that whole attempt fails without a plugin format correction, result, completion hook or ordinary continuation
- **AND** the logical reflection may replace it if it has authority and remaining whole attempts; neither failure nor settlement adds an ordinary loop.

### Requirement: Invalid owned submissions stay in the bounded correction flow
A normally completed terminal response belonging to the current private attempt SHALL count once as invalid when its designated file fails the data contract or its requested batch is forbidden. Safe diagnostics SHALL not echo raw invalid fields. The entire rejected batch SHALL be suppressed before effects; suppressed helpers SHALL not spend execution budget. Native schema/tool-error follow-ups SHALL not create uncounted responses. A missing, untouched, malformed or non-object terminal file SHALL also be invalid; an admitted helper-only response SHALL not be mistaken for terminal submission.

Correction SHALL retain one child, at most three consumed terminal answers per child and the original operation-wide helper allowance. The result file SHALL be reset between terminal answers after prior admitted writes settle. A cancelled/stale, setup/filesystem or provider failure SHALL remain distinct. A valid result awaiting durable completion SHALL not return an intermediate handoff to the main model.

#### Scenario: Missing field is corrected inside the reflection
- **GIVEN** a current non-aborted private terminal answer
- **WHEN** the model writes a result without `next_step`
- **THEN** no native tool-validation follow-up is sent for that response
- **AND** one invalid answer, the existing bounded warning and concrete same-child correction follow

#### Scenario: Valid correction after a schema-invalid attempt
- **GIVEN** the previous terminal answer supplied an invalid type and no helper lookups occur
- **WHEN** the next same-child answer writes valid fields
- **THEN** the result is accepted once through existing durable completion and continuation
- **AND** excluding provider transport retries, result-model requests equal the terminal answers used, with no acknowledgement request

#### Scenario: Three schema-invalid attempts
- **WHEN** three current normally completed terminal answers write invalid fields in a child
- **THEN** failure cleanup follows the third answer without a fourth result request in that child
- **AND** no result entry, hook or ordinary continuation is issued from that child.
