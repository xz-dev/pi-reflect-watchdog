## ADDED Requirements

### Requirement: Reflection finalization is separate from ordinary correction
After exhausting evidence, the current reflection child SHALL get at most five result-only model rounds across the logical operation. These SHALL NOT count against ordinary correction attempts; a valid five-field result SHALL settle immediately, and exhausting the window SHALL return the last invalid result to the existing correction policy. Cancellation and execution failures SHALL retain precedence and SHALL NOT be treated as invalid window responses.

#### Scenario: A valid result follows invalid finalization output
- **WHEN** a result-only round is invalid and a later round in the window writes a fresh valid result
- **THEN** the same child supplies the accepted result with no extra helper, acknowledgement or replacement child.
