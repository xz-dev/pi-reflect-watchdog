## MODIFIED Requirements

### Requirement: Reflect implements the canonical joint presentation contract
Reflect SHALL implement the shared row placement, theme-aware highlight, textual phase indication, elapsed-time cadence, responsive priorities, privacy and exact-operation cleanup defined by pi-continue-watchdog capability `watchdog-background-status`. The matching Continue change SHALL remain the joint tracking point; this repository SHALL track its own implementation and verification without redefining the shared contract.

#### Scenario: Both plugins are installed
- **WHEN** a private reflection and a private Continue decision run simultaneously
- **THEN** Reflect displays its own active phase in its existing row and Continue's row remains independently visible
- **AND** Reflect does not add another panel or require a cross-plugin runtime coordinator

#### Scenario: Reflect runs alone
- **WHEN** Reflect is installed without Continue
- **THEN** its local status row shows the same progress behavior without runtime access to the other plugin

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Reflect SHALL work without Continue installed, and both rows SHALL coexist without either plugin replacing the other.
