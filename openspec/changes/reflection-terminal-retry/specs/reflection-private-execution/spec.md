## MODIFIED Requirements

### Requirement: Reflection uses the shared private execution contract
Each logical reflection SHALL hold one slot and may use up to three sequential whole attempts through `pi-extension-utils/private-inquiry`: one initial attempt and at most two immediate replacements. An attempt that reaches fork SHALL use its own child and result location; a replacement SHALL start only after prior cleanup. All attempts SHALL inherit the captured parent's selected provider/model/thinking and full effective context under native compaction/exclusions and legacy folding. No alternate model or fresh/pruned conversation SHALL replace an unavailable fork. Runtime setup errors, typed execution failures, exhausted result correction and unexpected inquiry throws SHALL be eligible before publication, without classification by error text. Accepted decisions, abort, staleness and cancellation SHALL stop replacement. Reflect SHALL require Pi>=1.3.0 without upgrading global Pi.

#### Scenario: Selected model differs from default
- **WHEN** reflection is admitted from a non-default model/thinking selection
- **THEN** each child uses that captured selection and leaves main selection unchanged

#### Scenario: Full fork is unavailable
- **WHEN** no qualified source supports a full effective fork during any allowed attempt
- **THEN** no format attempt, fallback, main message or parent request occurs

#### Scenario: Winning replacement recovers the same operation
- **WHEN** an initial whole attempt fails, a replacement succeeds, and the original reflection is still current
- **THEN** the winning child supplies its own session and whole-attempt provenance under the same reflection identity
- **AND** one durable result and completion marker, one hook and one continuation are issued, without another admission.

#### Scenario: Revocation during cleanup
- **WHEN** an earlier attempt is draining at the time a reflection is cancelled or becomes stale
- **THEN** no successor starts and neither child events nor an obsolete result can authorize publication.
