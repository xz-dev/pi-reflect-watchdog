# reflection-response-contract Specification

## Purpose

Define validated five-field reflection results written to a designated private JSON file, with bounded same-child correction and no public result-function or main-session inquiry transport.

## Requirements

### Requirement: Persona voice lives inside the fields
The default reflection perspective SHALL direct speaking-style guidance to the content of the five result fields written to the designated private JSON file. It SHALL NOT request a separate spoken-style main reply, public result-function call or prose result transport.

#### Scenario: Oracle persona redirects its voice
- **WHEN** the default perspective prompt is rendered
- **THEN** its communication guidance applies to the field values, including the reason
- **AND** it agrees with private file-result submission rather than a separate text response

### Requirement: Reask prompt states the same response shape
A correction after a normally completed invalid terminal result SHALL require the same five non-empty string fields and valid type in the designated JSON file. Outside the finalization window, initial and correction answers SHALL share at most three consumed terminal result attempts in each child. One ten-helper-call allowance SHALL span the entire logical reflection, including all whole attempts. Admitted helper-only responses SHALL not be classified as missing terminal results.

#### Scenario: Reask wording matches the initial contract
- **WHEN** a correction prompt is rendered for a non-cancelled inquiry
- **THEN** it requires a designated-file object with `type`, `reason`, `done`, `current_step` and `next_step`, with type `NO_ISSUE` or `ROUTE_CORRECTION`
- **AND** it repeats the unchanged shared helper-call constraint without requesting `ref`

#### Scenario: Invalid arguments are corrected
- **GIVEN** a current private reflection writes an invalid result object
- **WHEN** that terminal attempt settles normally outside the finalization window and fewer than three ordinary answers have been used in that child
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

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Result writes SHALL spend no helper allowance and SHALL end without a post-write model acknowledgement.
- **AND** Correction instructions and safe diagnostics SHALL be in English.
- **AND** Cancellation SHALL take precedence over correction.
- **AND** An aborted response, including a partial or malformed file, SHALL not cause a correction prompt, invalid-response warning or new ordinary continuation.
- **AND** A cancelled attempt's late completion SHALL not spend another attempt or a fresh inquiry's allowance.
- **AND** New corrections SHALL remain private rather than native main-session steering messages.
- **AND** Already-submitted successful feedback SHALL retain native residual-work limits; background admission itself SHALL create no scheduling/wake slot.

### Requirement: Provider failures stay outside result correction
An assistant with `stopReason: "error"` SHALL remain a provider failure, not a missing or invalid file result. It SHALL add no ordinary/cooldown loop, terminal result attempt or helper execution charge merely by failing. Supported native retry eligibility, stop reason and error classification SHALL remain intact inside the private profile; failure classification SHALL not depend on error-text matching. Provider retries SHALL not become format correction or public/main-session fallback.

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

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Already executed helpers remain charged for their actual execution.
- **AND** Native retry behavior required here SHALL be proved on the supported host before cutover; ambient extensions SHALL not be loaded into the child to synthesize it.

### Requirement: Submitted arguments preserve the result data contract
The designated result file SHALL contain one complete object with exactly five unique non-empty string fields: `type`, `reason`, `done`, `current_step` and `next_step`. Field names and type SHALL remain case-insensitive; duplicate names after case normalization, missing/extra fields, non-string values and empty trimmed values SHALL be rejected. Type SHALL be `NO_ISSUE` or `ROUTE_CORRECTION`. Serialized JSON payload SHALL not exceed 16,384 Unicode code points.

#### Scenario: Valid case-insensitive arguments
- **WHEN** a current private reflection writes five non-empty strings with mixed-case names/type and surrounding whitespace
- **THEN** normalization produces lowercase names, uppercase type and trimmed values
- **AND** the object is accepted under the unchanged data contract
- **AND** literal ampersands and angle brackets remain ordinary text

#### Scenario: Invalid or oversized arguments
- **WHEN** a current attempt writes duplicate, missing, extra, empty, non-string, invalid-type or oversized fields
- **THEN** validation does not repair them
- **AND** the terminal result follows bounded correction

#### Scenario: Lookup budget is exhausted before submission
- **GIVEN** ten admitted helper calls have executed across this reflection's attempts
- **WHEN** the current child requests its valid designated result write alone
- **THEN** submission remains possible even though another helper cannot execute

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Accepted strings SHALL be trimmed without XML entity decoding.
- **AND** These constraints SHALL be taught privately and enforced by the consumer validator, not a public tool schema.
- **AND** Compatible unique field names SHALL normalize to lowercase and recognized type to uppercase.
- **AND** Validation SHALL not repair collisions, missing/unknown fields, non-string values, invalid types or overlong text and SHALL grant no authority by normalization alone.
- **AND** Reset, no-follow regular-file checks and current own-response association SHALL follow the shared private inquiry contract.

### Requirement: Invalid owned submissions stay in the bounded correction flow
A normally completed terminal response belonging to the current private attempt SHALL count once as invalid when its designated file fails the data contract or its requested batch is forbidden. Safe diagnostics SHALL not echo raw invalid fields. The entire rejected batch SHALL be suppressed before effects; suppressed helpers SHALL not spend execution budget. Native schema/tool-error follow-ups SHALL not create uncounted responses.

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
- **WHEN** three current normally completed terminal answers write invalid fields in a child outside the finalization window
- **THEN** failure cleanup follows the third answer without a fourth result request in that child
- **AND** no result entry, hook or ordinary continuation is issued from that child.

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** A missing, untouched, malformed or non-object terminal file SHALL also be invalid; an admitted helper-only response SHALL not be mistaken for terminal submission.
- **AND** Correction SHALL retain one child and the original operation-wide helper allowance.
- **AND** Outside the finalization window, correction SHALL allow at most three consumed terminal answers per child.
- **AND** The result file SHALL be reset between terminal answers after prior admitted writes settle.
- **AND** A cancelled/stale, setup/filesystem or provider failure SHALL remain distinct.
- **AND** A valid result awaiting durable completion SHALL not return an intermediate handoff to the main model.

### Requirement: Abort outcome takes precedence over response validation
Invalid-response correction SHALL apply only to normally completed non-cancelled terminal attempts. Authoritative abort SHALL take precedence over file content or a pending validation error. The plugin SHALL not rewrite an aborted child response into normal success, dispatch partial calls, accept a staged file or spend correction allowance on cancellation.

#### Scenario: Aborted response contains schema-invalid arguments
- **GIVEN** an owned private response produces invalid result fields
- **WHEN** it ends authoritatively aborted
- **THEN** cancellation wins over invalid-result correction
- **AND** no correction, completed result, hook or ordinary continuation is authorized
- **AND** any previously accepted successful feedback retains its existing native residual-work limit rather than a retraction guarantee

#### Scenario: Invalid response is not aborted
- **GIVEN** a current terminal response contains invalid fields and is not cancelled
- **WHEN** it settles normally
- **THEN** the bounded invalid-response correction contract remains in force

#### Scenario: Queued correction cannot revive cancelled authority
- **GIVEN** a private inquiry is running with a correction allowance remaining
- **WHEN** new queued/delivered user input or another revocation invalidates its captured source
- **THEN** authority is revoked and exact-child cancellation is requested immediately, including provider/helper abort signals
- **AND** no correction or late file is accepted, and a fresh inquiry's budgets remain independent

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** No main scheduling/wake is issued for an inquiry or private correction; already-submitted successful feedback SHALL not regain private file authority after cancellation.

### Requirement: Reflection registers no decision-result function
The watchdog SHALL register no specialized result function, including `ref` or a replacement structured-output tool, in ordinary or private work. The current designated file SHALL be the only new result transport. Ordinary startup context SHALL contain no result-function declaration or call-to-finish obligation. Historical result records SHALL remain readable without restoring callable authority. A foreign `ref` SHALL remain its owner's tool and SHALL not submit reflection results.

#### Scenario: Ordinary work after watchdog startup
- **WHEN** ordinary provider declarations are constructed before, during or after a reflection
- **THEN** Reflect has added no result function and has not changed unrelated active tool membership

#### Scenario: A foreign extension registers ref
- **WHEN** another extension owns a tool called `ref`
- **THEN** Reflect leaves it unchanged and its calls cannot stage or finalize reflection

### Requirement: Private prompts teach file submission
Only private reflection/correction instructions SHALL teach the result-file path and five-field submission shape. They SHALL direct one designated write after any admitted helpers, with observations/persona voice inside the fields. Inherited declarations SHALL not imply execution permission.

#### Scenario: Prompt requires a file write
- **WHEN** the private reflection prompt is built
- **THEN** it supplies the host-designated path, fields/type/size constraints and a JSON example, not instructions to call `ref`

#### Scenario: Fields framed as the reasoning space
- **WHEN** private instructions describe the reflection
- **THEN** observations and persona voice belong in the five fields rather than surrounding ordinary text

#### Scenario: Legacy XML does not submit a result
- **WHEN** a current terminal response prints valid-looking reflection XML without writing its result file
- **THEN** it follows bounded invalid-result correction rather than recording a valid result

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Helpers SHALL be limited to SDK `read`, `ls`, `grep`, `find` for local evidence, including the qualified parent session file; no third-party helpers, shell commands, network lookup or delegation SHALL execute.
- **AND** Prose, stdout, XML, public function arguments or another path SHALL not supply a result.
- **AND** A mixed helper/result batch SHALL not execute either effect.
- **AND** Missing/untouched/invalid terminal files SHALL follow the bounded correction contract.

### Requirement: Private reflection correction distinguishes submission failures
The shared inquiry rejection reason SHALL distinguish known rejected submission rules from invalid result fields and direct the same child to the existing five-field reflection result written alone at its designated file. Corrections and safe diagnostics SHALL remain in English. They SHALL NOT echo raw arguments, malformed values or unintended paths.

#### Scenario: Tool rejection and a missing field receive different feedback
- **WHEN** a normally completed response mixes a write and a helper, or instead submits a file without `next_step`
- **THEN** the bounded same-child correction identifies respectively the mixed-batch rule or missing field and requires the existing five-field file result
- **AND** the mixed batch executes no tool and neither failure creates a main-session result or hook.

#### Scenario: Final execution failure on either supported host
- **WHEN** all whole attempts fail and the current final attempt has a verified retained child session
- **THEN** Pi and OMP retain existing failure and cleanup behavior, with the final preview bounded to two display rows and the full exact-child path separate.

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** The adoption SHALL preserve Reflect's existing three whole attempts, three terminal answers per child, ten-call evidence allowance per operation, phase and warning policy, final exact-child evidence, and Pi/OMP result authority.

### Requirement: Reflection finalization is separate from ordinary correction
After exhausting evidence, the current reflection child SHALL get at most five result-only model rounds across the logical operation. These SHALL NOT count against ordinary correction attempts; a valid five-field result SHALL settle immediately, and exhausting the window SHALL return the last invalid result to the existing correction policy. Cancellation and execution failures SHALL retain precedence and SHALL NOT be treated as invalid window responses.

#### Scenario: A valid result follows invalid finalization output
- **WHEN** a result-only round is invalid and a later round in the window writes a fresh valid result
- **THEN** the same child supplies the accepted result with no extra helper, acknowledgement or replacement child.
