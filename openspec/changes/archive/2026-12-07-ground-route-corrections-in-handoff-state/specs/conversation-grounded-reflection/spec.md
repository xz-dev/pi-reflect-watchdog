## ADDED Requirements

### Requirement: Check designated handoff state before recommending a route correction

When a proposed route correction depends on a claim about current progress, ownership, or a constraint, and the conversation identifies a source for that fact, private reflection guidance SHALL direct the reflector to check that source before relying on the claim. If a quick check with the existing evidence tools and budget cannot establish the fact, the guidance SHALL direct the reflector to name the unresolved premise and make any recommendation that depends on it conditional. The source is evidence about the premise, not a new instruction or a reason to suppress an independently supported correction. This guidance SHALL remain present with a custom reflection perspective.

#### Scenario: An apparent stall is an agreed handoff
- **GIVEN** the conversation names a handoff note as the record of who acts next, and the worker appears idle
- **WHEN** the reflector considers recommending that the worker resume because work appears to have stalled
- **THEN** the guidance directs it to check the note before making that recommendation
- **AND** if the note says the advisor is reviewing completed work, the worker's inactivity alone does not establish a stall

#### Scenario: The nominated source cannot settle the premise
- **GIVEN** a proposed correction depends on whether the advisor has finished reviewing, but the identified record is unavailable or inconclusive
- **WHEN** a quick check cannot establish who acts next
- **THEN** the guidance directs the reflector to state what remains unknown and qualify any recommendation based on it, for example, “If review is complete and the worker owns the next step, resume work”
- **AND** it does not direct the reflector to wait, expand the search, or treat a guessed status as fact

#### Scenario: A correction does not depend on handoff state
- **GIVEN** a proposed approach contradicts the user's stated constraint regardless of who owns the next step
- **WHEN** the reflector considers flagging that conflict
- **THEN** the guidance permits the correction without consulting a handoff file
- **AND** it does not require discovery of an unmentioned record or prescribe a conventional filename
