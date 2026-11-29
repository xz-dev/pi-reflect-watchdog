## Why

OMP 19.2.1 discovers this package but rejects the upstream Pi TUI import before either watchdog command can register. OMP's in-process SDK can answer a prompt using a branched transcript; using that SDK lets us keep one watchdog without requiring users to install a second agent or give up private reflection.

## What Changes

- Ship one package with separate Pi and OMP entry points. Keep Pi's installation, commands, configuration, counters, notifications and private runtime unchanged. Target OMP 19.2.1 with local file-backed sessions first; make no claim about other storage backends or arbitrary OMP releases.
- Offer manual and automatic reflection on OMP, not just a successful load. Reuse the shared reflection, accounting, guarded-result and publication policies. Adapt host events, identity, configuration, presentation and child execution where their contracts differ.
- Use an OMP SDK child for private execution. Fork a **detached** manager at the frozen replayable anchor; preserve the parent session and its ability to keep working. Constrain the child to the existing read-only evidence budget and its designated result write.
- Prove Pi regression safety and OMP parity with deterministic, isolated host tests. Treat the observed SDK round trip as feasibility evidence, not proof of parent isolation, native `task` worker support or automatic trigger correctness.
- Out of scope: invoking OMP's public `task` or advisor as the reflection backend, launching a headless CLI child, fallback between backends, migrating sessions between hosts, or altering the separate terminal-failure retry policy. Running the **parent** without a TUI is not a child backend.

## Capabilities

### New Capabilities
- `omp-host-support`: loading and configuring the same package on OMP, translating host lifecycle and accounting observations, and exposing the existing commands, status and feedback.

### Modified Capabilities
- `reflection-private-execution`: retain the shared private execution contract while selecting the host-specific child runtime and requiring an isolated anchored fork on OMP.

## Impact

Package manifest/peer handling; `src/extension.ts`, `src/widget.ts` and `src/config-loader.ts`; the adapter to `pi-extension-utils/private-inquiry`; host integration fixtures, packaged smoke tests, installation docs and affected lifecycle models. Pi's pinned private runtime remains its own implementation detail. This proposal does not edit either host or require installation of public subagent tooling.
