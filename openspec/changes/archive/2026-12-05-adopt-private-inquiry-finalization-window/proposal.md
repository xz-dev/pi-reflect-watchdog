## Why

Reflect can reach the evidence-call boundary with useful findings. Both supported hosts should give its existing child an explicit opportunity to return those findings.

## What Changes

- Align Pi and OMP with the shared five-round result-only window and the existing reflection payload and cancellation rules.
- Update the shared dependency pin, lockfile and applicable approval entry.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `reflection-private-execution`: the child settles its final evidence batch before the explicit result-only request.
- `reflection-response-contract`: window rounds are separate from existing retry accounting.

## Impact

OMP and packaged Pi execution, reflection tests and the private reflection process model. Implements the Reflect slice of `pi-extension-utils` change `add-private-inquiry-finalization-window`.
