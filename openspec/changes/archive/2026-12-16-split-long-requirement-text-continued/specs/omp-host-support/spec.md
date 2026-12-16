## MODIFIED Requirements

### Requirement: Configuration and presentation belong to the active host
On OMP, the watchdog SHALL merge built-ins, the active OMP agent directory's `pi-reflect-watchdog.json`, then the project `.omp/pi-reflect-watchdog.json` if the host reports project trust. It SHALL NOT read Pi's global or project configuration as a fallback. Command behavior, withdrawal of plugin-pending requests, idle Escape takeover, and the privacy and placement rules of `watchdog-background-status` SHALL be preserved using the host's supported surfaces.

#### Scenario: Project and global settings differ
- **WHEN** a trusted OMP project overrides one limit and another limit exists only in the active OMP profile
- **THEN** the project value wins for the first limit and the profile value for the second, irrespective of `.pi` settings
- **AND** if trust is unavailable or denied, no project override is applied

#### Scenario: A request waits behind a running reflection
- **WHEN** a second manual request is pending and the user withdraws it with `/cancel-reflect` or its enabled effective shortcut
- **THEN** only that pending request is withdrawn and the existing private operation continues
- **AND** the TUI's single below-editor row or RPC's plain status exposes no private prompt, result path or tool arguments

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** RPC status SHALL be plain text; hosts without a TUI SHALL NOT require a terminal widget.
