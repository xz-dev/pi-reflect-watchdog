## 1. Pin down the two automatic boundaries

- [x] 1.1 In `test/runtime.test.ts` separate main completion from main start. Count automatic eligibility evaluations, reminder resets and private submissions independently. At 59/60 loops verify the 60th main completion counts once but causes zero decisions, resets or requests through final settlement. A tool-driven next start must evaluate 60 and launch once when eligible.
- [x] 1.2 Cover same-process and authenticated remote children in `test/runtime.test.ts` and `test/process-domain.test.ts`. Verify an accepted fresh child completion can still trigger with busy or idle main. Assert zero launches for child starts, duplicate/replayed observations, private turns or stale contributors, and at most one admission for an overlapping main start.

## 2. Move main evaluation without moving delivery

- [x] 2.1 Bind ordinary main `turn_start` in `src/extension.ts` and `src/omp-extension.ts` through the shared lifecycle in `src/watchdog.ts`. Retain main `turn_end` validation and accounting. Verify a multi-tool reply counts once only after all persisted results, with no evaluation until a real next start.
- [x] 2.2 Distinguish the owning attachment's completion from participating children using the existing process-domain identity. Share the threshold, cooldown and admission logic across main starts and qualified child completions. Verify one reservation and one reminder reset for simultaneous limits, no pending trigger, and capture of the latest replayable source without blocking parent work.
- [x] 2.3 Verify current counters rather than displayed values: test time crossing during a turn, cooldown at N and N+1, elapsed deadline, input reset before the start, abort hold, owner replacement and an outstanding inquiry. Assert no evaluation on ticks, main end, settlement or cleanup and no stale re-entry.
- [x] 2.4 Keep `/reflect`, manual queue release, result hooks and delivery independent. Update affected child-observation and drain fixtures. Verify both durable verdicts still steer busy Pi, follow earlier busy OMP work or wake idle main exactly once. Stale, failed, duplicate and cancelled outcomes must not publish or retrigger.

## 3. Verify host behavior and documentation

- [x] 3.1 Adapt the stock Pi lifecycle/private, cross-process and stock OMP boundary traces in `test/e2e/`. Verify a final main reply alone starts no inquiry, a real next turn starts one without user input, and independent child-triggered reflection and late-result wake still work.
- [x] 3.2 Update `README.md` and reconcile the historical `turn-end-reflection` purpose with the new boundaries when integrating the specification. Verify the examples distinguish accounting, automatic admission and native delivery while retaining existing configuration and capability paths.
- [x] 3.3 Align `docs/programming-thinking/private-reflection-readiness.idea.lean` and `docs/programming-thinking/pi-reflect-watchdog-lifecycle.idea.lean` with the two boundaries. Verify main completion alone cannot admit, child completion still can, and result delivery remains independent. Typecheck and run the affected models with `lean` and `lean --run`.
- [x] 3.4 Run `npm run check`, `npm run test:e2e` and `openspec validate reflect-at-main-turn-start --strict`. Confirm the host traces ran on Pi and supported OMP versions; report any unavailable environment separately from passing checks.
