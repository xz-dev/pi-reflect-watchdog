## 1. Shared policy integration

- [x] 1.1 Pin the verified `pi-extension-utils` revision and opt into exactly three whole attempts with cached lazy runtime acquisition. Test that an acquisition failure can recover with the same anchor and exactly one reflection admission.
- [x] 1.2 Use attempt-scoped child observation and source correlation. Reset only the per-child answer counter, not the operation's evidence budget. Test that a losing child's late events cannot affect the replacement and only the winner publishes. Verify on the shared executor boundary that eight of ten lookups leave two for the replacement and that `write` still works at zero.
- [x] 1.3 Verify a recovered reflection publishes one durable result/completion, hook and continuation, three failures emit at most one diagnostic of the final attempt, and cancellation cannot start another fork or publish any result. Preserve same-child correction warnings and the existing native provider behavior.

## 2. Verification

- [x] 2.1 Document the retry and helper budgets in the README and affected Lean process models; typecheck and run the affected models. Run `npm run check` and `npm run test:e2e:fast`, including a packaged replacement recovery test and exhaustion without a wake.

Verified: `npm run check` (238 tests) and `npm run test:e2e:fast` (38 tests). Packed replacement used only the remaining two lookups and published once; exhaustion used nine terminal answers, one final notice and no wake. The updated Lean model typechecked and ran with Lean 4.35.0; the independent semantic reader stopped before returning a report.
