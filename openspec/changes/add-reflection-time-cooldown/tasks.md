## 1. Cooldown policy

- [x] 1.1 Extend `src/branch-accounting.ts` and the shared watchdog gate to derive a deadline from the selected branch's paired completion and the effective `taskMinutes × 1.5`. Verify in `test/branch-accounting.test.ts` and `test/runtime.test.ts` that the default and an overridden duration work, that one millisecond before the deadline is still inside and the deadline itself is outside, and that N is still inside the loop window while N+1 is outside.
- [x] 1.2 Verify in runtime and branch tests that automatic dispatch depends on a fresh eligible completion, that suppressed events still reset reminders without replay, that manual `/reflect` bypasses cooldown, and that reload/navigation uses the selected branch's paired timestamp without starting a new timer. Cover absent pairs and historical pairs without a usable timestamp.
- [x] 1.3 Update the cooldown policy and proofs in `docs/programming-thinking/pi-reflect-watchdog-lifecycle.idea.lean` to preserve the inclusive loop boundary and prove either-condition expiry. Check and run that exact file with `lean` and `lean --run`.

## 2. Status and integration

- [x] 2.1 Render both remaining values in the shared full/compact status text. Verify in `test/widget.test.ts` the existing duration format, the timed `0 loops` boundary, loop-only fallback, and no cooldown suffix when either condition ends.
- [x] 2.2 Reuse the display ticker for idle countdowns. Verify with a controlled clock in `test/runtime.test.ts` that TUI/RPC status clears after idle expiry, stale refreshes do not survive a branch/session switch, and a display-only tick neither changes accounting nor submits a reflection.
- [x] 2.3 Run `npm run check` and exercise the shared cooldown/status path on both supported hosts using the existing Pi and OMP test harnesses.
