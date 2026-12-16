## MODIFIED Requirements

### Requirement: Official aggregate activity controls memory clocks

The watchdog SHALL count elapsed time whenever at least one participating Pi agent is officially working and SHALL freeze elapsed time when all participating agents are idle. The initial counting switch SHALL be zero and the working switch SHALL be one; enabling it SHALL NOT add an initial second. Parallel agents SHALL contribute the union of their working intervals, not a sum of per-agent durations.

#### Scenario: Idle freezes rather than adding a second on resume
- **GIVEN** the aggregate has accumulated 12 seconds and its configured idle-reset gap has not expired
- **WHEN** all agents become idle and later one resumes work
- **THEN** the clock remains at 12 seconds through idle and resumes counting from that value
- **AND** neither the idle interval nor an artificial starting second is added

#### Scenario: Main stops while a child works
- **WHEN** the main becomes idle but a participating child continues working for five seconds
- **THEN** both applicable clocks advance by five seconds
- **AND** another simultaneously working child does not double that duration

#### Scenario: Reflection counts time but not ordinary loops
- **WHEN** only the reflection inquiry is working
- **THEN** elapsed time advances according to Pi's official activity
- **AND** inquiry replies do not advance ordinary loop counts or cooldown

#### Scenario: Existing long-idle reset remains distinct from pausing
- **GIVEN** the idle-reset gap is 60 seconds
- **WHEN** work resumes after exactly 60 seconds of aggregate idle
- **THEN** the existing cycle resumes
- **WHEN** work instead resumes after more than 60 seconds of aggregate idle
- **THEN** the full cycle is reset before new work is accounted

#### Scenario: Abort hold does not hide continuing child activity
- **GIVEN** a true main abort has reset the cycle and established its explicit-input hold
- **WHEN** a participating child continues working and completes valid turns
- **THEN** its post-reset activity can be counted and displayed
- **AND** those counters and turns do not release hold or submit reflection
- **AND** explicit re-entry resets the held cycle before automatic eligibility resumes

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Reflection and native retry or compaction activity SHALL follow the same Pi activity signal, even though their messages do not necessarily qualify as ordinary loops.
- **AND** Elapsed active and task time SHALL remain memory-only.
- **AND** A real ordinary user message SHALL reset the full cycle.
- **AND** Accepting an automatic threshold event, including an event consumed by existing cooldown, SHALL reset task time and reminder-loop budgets while preserving active-cycle time and loops.
- **AND** The existing configured long-idle reset policy SHALL remain: a gap strictly exceeding its limit resets the full cycle when work resumes; a shorter or equal gap resumes the frozen cycle.
- **AND** True main abort SHALL retain its separate full-cycle reset and explicit-input hold contract.
- **AND** The hold SHALL inhibit reflection submission, not observation of continuing child work; explicit re-entry SHALL reset the cycle before releasing that hold.
