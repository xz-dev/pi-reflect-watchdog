## ADDED Requirements

### Requirement: Status shows both automatic cooldown limits

While automatic cooldown is active, Reflect SHALL show the number of loops remaining and the time remaining, using the existing duration format (for example, `Reflect Watchdog (4 loops | 12m8s disable)`). This applies to full and compact terminal layouts and to existing plain-text RPC status, subject to existing width and clipping rules. When there is no usable deadline, the display SHALL retain the existing loop-only representation.

The presence of the combined label SHALL follow the actual cooldown decision, not a positive displayed loop count. Display updates SHALL continue while the attached session is idle until the deadline expires. Once either condition has ended, the next display refresh SHALL remove the cooldown label. Cooldown refreshes SHALL NOT change activity or task accounting, emit a notification, or evaluate reflection thresholds.

#### Scenario: Both cooldown limits are shown
- **GIVEN** cooldown is active with four loops and 12 minutes and 8 seconds remaining
- **WHEN** the watchdog renders status with sufficient space
- **THEN** the cooldown suffix reads `(4 loops | 12m8s disable)`

#### Scenario: The inclusive loop boundary remains visible
- **GIVEN** the Nth eligible loop has completed and the time condition still holds
- **WHEN** the watchdog renders status with sufficient space
- **THEN** the combined cooldown label remains visible and shows `0 loops` alongside the remaining time

#### Scenario: Time runs out while idle
- **GIVEN** the combined cooldown label is visible and no ordinary activity resumes
- **WHEN** the deadline expires
- **THEN** the next status refresh removes the label without waiting for a new loop
- **AND** no reflection or per-tick notification is emitted
