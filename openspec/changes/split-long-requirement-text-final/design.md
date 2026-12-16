## Context

See proposal.md for why these requirement bodies are being split. The OpenSpec CLI strict mode rejects a requirement description longer than 500 characters. Archive replaces a MODIFIED requirement with the whole block, so each block keeps its header and every current scenario.

## Goals / Non-Goals

**Goals:** Make the listed main specs pass `openspec validate --specs --strict` without dropping or adding rules.

**Non-Goals:** No change to runtime behavior, requirement names, scenario headings, validation thresholds, or the OpenSpec CLI version.

## Decisions

### Keep the leading sentences and continue the rest

The measured body is the text the CLI counts: fenced examples are not counted, and blank lines are not counted. Keep the longest leading run of original sentences that stays within 500 characters and still contains SHALL or MUST. Put every later original sentence, unchanged, under `#### Scenario: Requirement statement continued`. A fenced example stays with the sentence that contains it.

Splitting one requirement into several ADDED requirements would rename the normative home of existing rules. The continuation scenario leaves the requirement identity and its existing scenarios in place.

### One change holds at most ten requirement deltas

The CLI rejects a change with more than ten deltas. Requirements are grouped in source order across the five changes. A later change does not repeat a requirement an earlier change already splits.

## Risks / Trade-offs

- [A sentence boundary is misread] → The generator rebuilds the measured body from the split sentences and refuses to write a block that drops a sentence, a scenario heading, or a fenced example.
- [Archive rewrites a requirement twice] → Each requirement belongs to one change. Archive syncs that change once.
