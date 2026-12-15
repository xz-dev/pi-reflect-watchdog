## MODIFIED Requirements

### Requirement: Stale cleanup preserves accounting without self-triggering
Automatic admission SHALL retain its reminder-boundary reset even if the child later becomes stale. Fresh explicit takeover SHALL retain the full-cycle reset. A stale drop SHALL NOT roll back admission, reset accrued parent work, add completion or cooldown records, latch intent, reevaluate thresholds, or launch a replacement. Only a later ordinary main turn start or a fresh valid participating-child completion that meets current thresholds and cooldown SHALL admit another automatic inquiry.

#### Scenario: Repeated stale completion callbacks
- **WHEN** a stale child settles repeatedly and no new qualifying automatic boundary occurs
- **THEN** zero new children, reports, hooks or parent requests are created
- **AND** counters and historical cooldown records remain unchanged by the drops.

#### Scenario: Main work completes after stale cleanup
- **WHEN** new main work brings counters to a threshold but the main loop ends without another start or a child trigger
- **THEN** cleanup and main completion do not evaluate the threshold or reserve another inquiry.
