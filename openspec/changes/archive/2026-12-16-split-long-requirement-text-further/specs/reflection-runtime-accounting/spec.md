## MODIFIED Requirements

### Requirement: Delayed refresh does not accumulate timer drift

Under a responsive host, the watchdog SHALL update displayed time and loop values at a one-second cadence. Elapsed time SHALL be measured independently of the number of timer callbacks, retaining sub-second remainder across observations. Ordinary callback delay SHALL NOT accumulate permanent undercount. Runtime state changes SHALL be observed promptly rather than waiting for the next display sample, and threshold evaluation SHALL use fresh accounting rather than the previous rendered sample.

#### Scenario: A late callback catches up without permanent drift
- **GIVEN** an agent remains working and no suspension-sized gap occurs
- **WHEN** three expected refreshes have been serviced only twice after 3.2 seconds of elapsed time
- **THEN** measured time is approximately 3.2 seconds rather than two seconds
- **AND** the display shows three whole seconds with the remainder preserved

#### Scenario: A suspended process resumes through a child update
- **GIVEN** the last proof-of-life observation was five minutes ago and the clock was counting
- **WHEN** a child update arrives before the next timer callback
- **THEN** at most one second of that gap is charged
- **AND** no burst of missed timer ticks or automatic reflection requests is produced

#### Scenario: Counter publication is not an automatic trigger
- **WHEN** a one-second refresh, busy-state change, or ordinary counter synchronization reports a crossed threshold
- **THEN** the display can reflect the current values
- **AND** no automatic reflection is submitted or retained for later dispatch by that observation alone

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** A proof-of-life observation gap exceeding ten seconds SHALL be treated as a suspended interval: at most one normal second of that gap SHALL be counted, and missed ticks SHALL NOT be replayed.
- **AND** This is an explicit approximation, not a guarantee of distinguishing process suspension from a long event-loop stall.
- **AND** It SHALL apply before charging elapsed time regardless of which observation first arrives after the gap.

### Requirement: Loop values derive from Pi branch history

The watchdog SHALL obtain finalized history through supported Pi session APIs and derive loop counts from the active branch and applicable cycle boundary. It SHALL NOT directly open, parse, watch, or rewrite session JSONL, count every file entry across abandoned branches, or use compacted model context as a substitute for branch history. An in-memory Pi session SHALL support the same counting behavior.

#### Scenario: Valid and invalid replies coexist
- **WHEN** the active branch contains a nonblank ordinary stop reply, an ordinary tool-use reply with three calls, a provider error, an aborted reply, a length-limited reply, a thinking-only reply, and an inquiry reply
- **THEN** exactly two ordinary loops are counted

#### Scenario: Compaction leaves branch accounting intact
- **GIVEN** ten valid replies precede a compaction entry on the active branch
- **WHEN** the model-visible context no longer contains those ten replies
- **THEN** those replies still count if they lie within the applicable cycle window returned by Pi history APIs

#### Scenario: A fileless session and repeated refreshes
- **WHEN** a Pi session with no transcript file exposes four valid in-window replies and is refreshed repeatedly
- **THEN** the loop count remains four without filesystem access or event-based double counting

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** A valid loop SHALL be a finalized assistant reply with stop reason `stop` or `toolUse`, no nonempty error annotation, no plugin-inquiry correlation, and at least one nonblank text block or tool-call block.
- **AND** Error, aborted, length-limited, empty, thinking-only, and plugin-inquiry replies SHALL NOT count.
- **AND** Multiple tool calls in one assistant reply SHALL count as one loop, not one loop per tool.
- **AND** Repeated observation of the same finalized entry SHALL NOT increment counts again.

### Requirement: Children contribute through the existing process domain

Each participating attachment SHALL derive its own loop contribution through Pi APIs. The aggregate SHALL combine the main's current-window loops with accepted child contributions without counting inherited fork history twice. Root loops SHALL include main work only; all loops and active-cycle loops SHALL include eligible participating child work in their respective windows. Accepted child work SHALL remain counted after that child becomes idle or leaves, until the applicable cycle resets.

#### Scenario: Fork ancestry is not child work
- **GIVEN** a child starts from copied parent history containing six valid replies
- **WHEN** that child produces two new valid replies in its contribution scope
- **THEN** the child adds two all-loops contributions and no root-loop contribution

#### Scenario: A finished child and duplicate replay
- **GIVEN** a child's three loops have been accepted
- **WHEN** it leaves or its same checkpoint is received again
- **THEN** those three loops remain counted exactly once
- **AND** neither event independently triggers automatic reflection

#### Scenario: An old update arrives after reset
- **WHEN** a delayed child update belongs to a superseded branch or accounting generation
- **THEN** it cannot restore old loop budget or authorize reflection in the new scope

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** The existing transport identity, authentication, sequencing, generation, and reconnect/replay safeguards SHALL remain effective.
- **AND** Synchronization or restored history can repair counts but SHALL NOT impersonate a new live turn-completion event.
- **AND** A branch or cycle reset SHALL prevent stale contributions from an earlier scope being applied to the new window.
- **AND** This capability SHALL NOT promise reconstruction of absent historical child sessions after the whole process domain has been destroyed.

### Requirement: Plugin pause controls are absent

The watchdog SHALL expose no plugin-owned counting pause/resume interface, paired pause-hook subscription, or alternative counting-pause state. Legacy `hookPauses` configuration SHALL be silently ignored and SHALL NOT alter activity, counters, rendering, or reflection eligibility. Invalid supported configuration fields SHALL retain existing bounded diagnostics without preventing startup.

#### Scenario: An old pause hook is emitted
- **GIVEN** Pi reports a participating agent as working
- **WHEN** another extension emits a hook formerly configured to pause the watchdog
- **THEN** the watchdog continues accounting according to Pi activity
- **AND** startup with the obsolete setting does not recreate a pause subscription

#### Scenario: Legacy configuration does not produce startup noise
- **GIVEN** global and trusted project configurations contain `hookPauses`
- **WHEN** the watchdog starts or reloads
- **THEN** it emits no diagnostic for `hookPauses`
- **AND** invalid supported fields still produce bounded configuration diagnostics

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Native Pi activity, the separate abort dispatch hold, withdrawal-only manual cancellation, and normal session cleanup SHALL remain available; removing counting pause controls SHALL NOT remove those contracts, result validation, or transport safeguards.
