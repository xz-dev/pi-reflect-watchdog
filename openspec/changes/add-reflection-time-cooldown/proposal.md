## Why

Automatic reflection cooldown currently depends on ordinary loops. When few loops complete, the watchdog can still suppress an otherwise eligible reflection long after the previous one finished. A deadline derived from the configured task limit bounds that wait without introducing a second setting.

## What Changes

- Add a wall-clock cooldown deadline at the completed reflection's timestamp plus `1.5 ×` the effective task limit. The current 20-minute default yields 30 minutes; the deadline is not a fixed 30-minute constant.
- Block automatic reflection only while both cooldown conditions hold. Preserve the existing loop calculation and its intentional inclusive boundary: loop N is still inside the loop window; loop N+1 is outside it. An expired deadline bypasses the loop window.
- Show the remaining loops and time in the existing status display, for example `Reflect Watchdog (4 loops | 12m8s disable)`, using the existing duration format.
- Preserve manual `/reflect`, reminder reset on a suppressed threshold event, and fresh-completion-only automatic dispatch. A deadline does not start or replay a reflection.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `turn-end-reflection`: Add a time bound to automatic cooldown while retaining the inclusive loop window and existing dispatch rules.
- `watchdog-background-status`: Expose the combined cooldown countdown and clear it when cooldown stops, including while idle.

## Impact

Shared watchdog branch accounting and dispatch, Pi and OMP status rendering, and their tests. No new configuration, persistence format, public API, or dependency.
