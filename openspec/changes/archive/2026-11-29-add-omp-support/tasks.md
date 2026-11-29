## 1. Prove the OMP boundary before changing the watchdog

- [x] 1.1 Pin OMP 19.2.1 for the host acceptance harness; reuse `scripts/e2e/fake-provider.mjs` or its deterministic response fixtures with a temporary profile. Verify a scripted local turn can complete without any user credential, global install or paid endpoint.
- [x] 1.2 Build the detached-anchor fixture using a separate SDK manager. Run the `P-after`/`C-private` test from `design.md`: compare parent ID, file, branch, child provenance and provider inputs before and after success, partial setup failure and cancellation. Block subsequent rollout if the live parent changes destination, waits for private inference or sees private traffic.
- [x] 1.3 Record deterministic OMP host events **and persisted entries** for ordinary final text, two tool results, duplicate text, retry, compaction, explicit input, abort and branch/switch. Verify which observation certifies a committed turn and which only samples idle/abort; assert that a completed ordinary turn can be identified once without an invented `agent_settled` event.
- [x] 1.4 Compare the checked-out `reflection-private-execution` requirement with `reflection-terminal-retry` if still active. Verify both changes' scenarios survive the intended integration order; do not add a retry loop to the OMP driver.

## 2. Separate the host entry points without changing Pi behavior

- [x] 2.1 Extract only imports/actions that differ: UI and width/key helpers, configuration locations, event/identity conversion and `PrivateInquiryServices.createRuntime`. Keep the shared coordinator, branch policy, protocol parser and publisher. Verify `npm run check` and existing Pi integration fixtures pass with the current Pi entry and pinned runtime.
- [x] 2.2 Add the OMP entry and `omp.extensions` alongside the existing `pi.extensions`; isolate both module graphs. Install one packed artifact into two clean fixtures. Verify each host discovers exactly one registration, with no second CLI, OMP import on Pi, blocked Pi TUI import on OMP or reliance on checkout devDependencies.
- [x] 2.3 Wire profile/project config and trust through the host adapter. Test defaults, named OMP profile, trusted/untrusted project overrides and invalid values; a conflicting `.pi` file must not change OMP values and Pi's precedence must stay unchanged.

## 3. Deliver one private manual reflection end to end

- [x] 3.1 Plug the detached OMP SDK child into the shared inquiry executor. Verify a non-default model/provider/thinking selection, fork mid-tool-batch, delayed setup, compaction/exclusion and history folding against actual child requests. An unavailable full fork or selected model must produce a bounded setup failure, no substitute session/model and no CLI spawn.
- [x] 3.2 Expose only the bounded evidence readers and the guarded designated-file write. Test the advertised tools and their execution, including disallowed shell/task tools, a write to another path, ten accepted helper calls across corrections and an allowed designated write at zero remaining. An invalid file must correct in the same child; assistant prose alone never completes it.
- [x] 3.3 Connect exact-child observations, provider/helper abort and disposal. Verify cancellation at setup, streaming, helper execution and result validation neither aborts unrelated work nor leaves a live child, listener, timer or occupied slot. Late callbacks after takeover must publish nothing.
- [x] 3.4 Run `/reflect <supplement>` on an eligible OMP parent. Verify the report reflects its frozen context, durable result and completion marker precede exactly one hook and one continuation, and the next main provider request contains only the allowed handoff. Cover OMP busy follow-up, idle triggering, reload and no-result/failure paths.

## 4. Enable automatic triggers, takeover and presentation

- [x] 4.1 Translate the qualified OMP completions from 1.3 into the existing accounting interface. Test one multi-tool assistant reply counts once only after all results persist; distinct identical-text replies count separately. Duplicates, replay, ordinary errors, partial batches, timers, idle edges and private replies create no new threshold event.
- [x] 4.2 Bind host main/sub identity to authenticated participation. With main idle and an enrolled ordinary child working, verify union (not summed) active time, all-only child loops, one main-owned threshold inquiry and no second owner. While only the private child works, verify time advances without ordinary loops. Unenrolled workers must not be guessed into the totals.
- [x] 4.3 Map explicit interactive/RPC input, native abort, compaction end/failure, session navigation and shutdown. Test cancelled navigation revokes the old result; failed compaction clears stale activity; synthetic/user-role replay cannot release abort hold, while fresh explicit re-entry resets then releases it.
- [x] 4.4 Implement OMP's below-editor row, report renderer, keyboard handling and plain RPC status. Test narrow/wide rendering, control-sequence sanitizing, per-operation cleanup, configured/disabled/conflicting shortcut, pending-only `/cancel-reflect`, and idle Escape targeting the owned active child. Verify print/RPC startup never requires terminal components or writes progress to the transcript.

## 5. Release checks and documentation

- [x] 5.1 Run the same packaged manual/automatic/failure/cancellation scenarios on Pi and OMP plus `npm run check` and the Pi e2e suite. Assert ordinary work continues during private work, only eligible durable results publish and historical entries still restore without replay. Record the tested host/runtime versions and commands.
- [x] 5.2 Update installation and compatibility docs with verified install, config, modes and supported local OMP storage; explain the SDK child is neither the public task worker nor a headless fallback. Check the commands against clean profiles and update/typecheck/run affected `docs/programming-thinking/*.idea.lean` models against the agreed lifecycle.
- [x] 5.3 Validate this change with `openspec validate add-omp-support --strict`, reconcile the overlapping private-contract delta again before archive, and check the final diff contains no personal profiles, keys, session artifacts or unrelated changes. Do not advertise OMP support until the isolation and packaged-host gates pass.
