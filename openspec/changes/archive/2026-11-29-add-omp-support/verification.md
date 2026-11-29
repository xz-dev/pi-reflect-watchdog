# Packaged verification

The final worktree incorporates the archived terminal-retry change and its hardened dependency pin (`3dab306`). The OMP private execution requirement is additive; it does not replace the shared retry or evidence-budget policy.

Tested with Pi 1.4.0, OMP 19.2.1 (stock local file-backed sessions), Node v26.13.1, Bun 1.4.5, and synthetic loopback model providers. One tarball, SHA-256 `be78c4a889c4e7d6973d4674b451cb030cdfb6e41b8ef22154dc434c0381a018`, was supplied to all three E2E runs. All exited zero; none skipped tests.

| Check | Result |
| --- | --- |
| `npm run check` | Lint, typecheck, 241 unit tests and build passed |
| Stock Pi E2E | 20 passed |
| Stock OMP E2E | 25 passed |
| Distribution, process-domain transport, harness and cleanup | 21 passed |

Reproduce from the worktree after installing dependencies. Use an output directory outside the source tree. The OMP CLI is from the pinned dev dependency; tmux is required for the real-terminal tests.

```sh
npm run check
out=$(mktemp -d /var/tmp/watchdog-matrix-XXXXXX)
export PI_WATCHDOG_E2E_TARBALL=$(node scripts/pack.mjs "$out" | tail -1)
export PI_WATCHDOG_E2E_OMP_CLI="$PWD/node_modules/@oh-my-pi/pi-coding-agent/dist/cli.js"
sha256sum "$PI_WATCHDOG_E2E_TARBALL"
node --test --test-concurrency=1 test/e2e/stock-pi-*.test.mjs
node --test --test-concurrency=1 test/e2e/stock-omp-boundary.test.mjs
node --test --test-concurrency=1 test/e2e/{cleanup,distribution,process-domain-cross-process,run-tests,tmux-security}.test.mjs # bash
```

Both hosts exercised manual and automatic results, failures, cancellation and busy/idle delivery. The OMP package was installed in a clean profile without the Pi CLI; tests exercised a real interactive terminal (wide and narrow), configured/disabled/conflicting cancel shortcuts, exact-child idle Escape, provider request contents after compaction, and reopening without replay. Two transport tests failed on an earlier candidate in a combined run and passed separately on that candidate. Both also passed together in the final candidate's shared suite; no earlier results are counted above.

Lean 4.35.0 typechecked and ran `docs/programming-thinking/private-reflection-readiness.idea.lean`. The independent reader confirmed the host-delivery rule at SHA-256 `4738648815414790760376f5cb1feae3f5a0be533f23a77db080108a2d89591a`. The formal result is conditional on the model's authority/durability assumptions; real provider calls, terminal interaction and storage ordering are covered by tests, not the theorem.
