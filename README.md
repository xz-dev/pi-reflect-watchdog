# pi-reflect-watchdog

Reflection watchdog for Pi and oh-my-pi (OMP). The host selects its entry point from the same package; you do not need the other CLI.

## Behavior

- Pi lifecycle state comes from `agent_start`, live `probePiAgentState`, and authoritative `agent_settled`.
- Loop values derive from finalized replies on Pi's selected branch (`getBranch()`), not callback arrivals, raw JSONL, or compacted model context. One assistant reply counts once, including multi-tool replies, only when the reply ends with `stop` or `toolUse`, has no `errorMessage`, is not a plugin inquiry reply (any `details.piInquiry`), and contains non-empty text or a tool call. The same rule drives the reflect cooldown.
- These never count: provider and gateway failures (`error`), `aborted`, `length`, `pending`, `deferred`, unknown outcomes, replies a plugin rewrote (for example `pi-continue-watchdog:preempted`), other plugins' inquiry replies, and empty or thinking-only replies. These exclusions do not change official busy-time accounting.
- Fresh current-main `input` with source `interactive` or `rpc` records a full boundary and resets active/task time and active/root/all loops before releasing any abort hold. A user-role message alone never proves explicit input. Plugin-owned reflection inquiries, folds, continuations, assistant messages, and non-main observations do not reset the cycle.
- Reflection runs in a private background fork of the main session (shared `pi-extension-utils/private-inquiry` runtime, Pi>=1.3.0). Admission freezes the latest replayable persisted anchor, model and thinking level at trigger time and never waits for, blocks or aborts main work. Child prompts, evidence lookups, corrections and the result file never enter the main session, its provider requests or summaries. Only a current, durably recorded result reaches main.
- A terminal assistant abort detected from the branch suffix captured at main `agent_start` cancels the old reflection cycle: authority is revoked and the exact private child is aborted; its staged result, pending automatic intent, and any manual request still waiting in the plugin queue are discarded. No retry warning, completion hook, report, or continuation is produced for the cancelled work. The abort also installs a post-abort hold that keeps the watchdog from dispatching any reflection until new explicit user input (interactive or user-client RPC) or a new user-invoked `/reflect`; timers, child counters, pause-end hooks, extension-origin user-role messages, and background-started runs do not release it. A missing boundary or non-aborted settlement never infers a takeover, and a settlement whose run already saw newer explicit input does not re-hold the user's fresh cycle.
- Accounting, automatic admission and native delivery are three separate boundaries:
  - **Accounting.** A fresh valid ordinary main or participating-child `turn_end`, after persistence and its whole tool batch, counts once. A main `turn_end` only accounts: it never tests limits, consumes cooldown or the reminder window, freezes a source, stores a pending decision or starts an inquiry.
  - **Automatic admission.** The current main evaluates the root-loop, all-loop and task-time limits (OR semantics) and cooldown only at a real ordinary main `turn_start`, including the next turn after tools, using the accepted process-domain counters (never the status-row sample). A fresh accepted participating-child completion (another in-process Pi attachment or an authenticated remote peer) keeps its own immediate decision, even while main is idle or busy. Eligible reflection starts its private child immediately and never waits for parent work. If main answers finally and no next turn starts, nothing is evaluated and no private or parent request is sent. Child starts, private inquiry turns, repair, replay, timer/publication, ownership changes, settlement and cleanup never trigger or latch automatic work; held or outstanding-inquiry boundaries leave no deferred request, and cooldown consumes the reminder window at the deciding boundary without dispatch.
  - **Native delivery.** A current durable result is delivered when it lands, independent of any later turn: native steering on busy Pi, an ordered follow-up on busy OMP, or one triggered ordinary request on idle main.
- `/reflect [optional supplement]` starts a private child immediately when this attachment is the current main, even while the ordinary agent is busy; it reserves no native steering slot. A request only waits in a plugin-side queue while another reflection is still running; that waiting request can be withdrawn with the cancel shortcut (default `alt+x`) or `/cancel-reflect`, and the status row shows the queued state with the effective cancel gesture. Repeating `/reflect` while one request is waiting keeps the first request.
- In the TUI, Escape while main is idle and this attachment owns a running private reflection is a user takeover: it aborts that exact child, discards queued manual requests and resets the cycle, with one quiet notice and no result, hook or continuation. Escape while main is busy, other keys, and Escape after the work ends pass through to Pi.
- Abort is cooperative: a host that never settles an aborted child prompt keeps the reflection slot held until session shutdown; the slot is never force-released.
- Active/task clocks count the union of official working intervals, including the exact private child's working time, retry and compaction activity. Private child turns and historical inquiry replies remain excluded from ordinary loops. Monotonic memory-only elapsed time retains milliseconds; display/accounting cadence is one second, not one second added per callback. Observation gaps over ten seconds credit at most one normal second: approximate suspension handling, not exact physical sleep detection. Idle freezes clocks; work resuming strictly beyond `idleResetGapSeconds` resets the full cycle. Full/reminder boundaries are recorded through Pi metadata, never cumulative ledgers or elapsed-time persistence.
- Main loops reconstruct from selected branch boundaries; participating children contribute only work after attachment/reset baselines, excluding inherited fork ancestry and ignoring child-local input/reset markers. Accepted departed-child work remains until reset. Successful new/fork/resume/reload/tree replacement resets clocks and rebuilds loops; ordinary append, compaction and cancelled navigation do not. Same-session tree navigation never releases abort hold. Startup and selected-history adoption deliberately permit legacy user/completed-inquiry reconstruction; missing historical cooldown-skip/idle anchors cannot be recovered retroactively. Live main scans require recorded markers.
- Counting-pause configuration, hooks, state and public/private control APIs are removed. Abort hold gates submission, not accounting or independent child work. Private child accounting uses authenticated v4 snapshots plus separate finalized live-completion identities; mixed-version rollout is unsupported and needs a fresh coordinated domain.
- The child submits its result by writing one JSON object to a designated private result file with the `write` tool: five unique nonblank string fields (`type`, `reason`, `done`, `current_step`, `next_step`), `type` `NO_ISSUE` or `ROUTE_CORRECTION`. Reflect registers no result function; a foreign `ref` tool is untouched. A text-only or invalid terminal answer gets a private correction in the same child, up to three answers per child. Reflect immediately retries a failed whole attempt with the same captured inputs and a fresh child, at most twice. It stops instead if `runtime.fork` reports a Node size-limit error code directly or through a wrapped cause. Native session I/O maps V8’s uncoded `RangeError: Invalid string length` to a size-limit code. Message text alone never stops retries. Cancellation ends the chain, and only the winning child can publish.
- After a fork size-limit failure, this attachment remembers the failed anchors for each session. While the active branch contains any of them, automatic triggers neither start a reflection nor reset the reminder window. Other branches remain eligible. You can retry with `/reflect`; a successful decision clears the guard for that branch.
- On terminal failure, even before the third attempt, Reflect issues one warning with the final error preview (when available) and either the verified absolute path to that failed attempt’s private JSONL (`Private session JSONL retained: …`) or an honest unavailable reason. Successful, cancelled and stale reflections emit no path notice. The retained file stays local: it is not replayed, resumed, uploaded, or included in reports, feedback, hooks or model context. It can contain inherited private history; review before sharing and delete it when finished.
- Historical sessions that used the earlier main-session `ref` inquiry remain readable; their records grant no new authority.
- Every valid result is stored as a context-excluded entry on the current session branch; the next reflection receives the latest valid report as fallible historical assistant analysis, not the user's words.
- After the result and completion marker are stored, one best-effort `reflection-completed` semantic hook publishes `REFLECTION_TYPE`, `REASON`, and `NEXT_STEP` to current listeners.
- Both `NO_ISSUE` and `ROUTE_CORRECTION` deliver the report and exactly one ordinary continuation: native steering on busy Pi, a follow-up behind earlier queued work on busy OMP (so the running tool batch, including `wait`, is not interrupted), or one triggered request while idle, including manual `/reflect`; that continuation counts normally. A completed reflection starts the automatic cooldown.
- One logical reflection shares up to 10 `read`/`ls`/`grep`/`find` evidence calls across all answers and replacement children; the runtime executes nothing else. Writing the result does not consume that budget. Native provider retries are separate, so the answer limit is not a provider request cap.
- Result field names and the reflection `type` value are case-insensitive.

## Returning to ordinary work

Reports keep their existing text and formatting. Automatically triggered reports reach ordinary model requests as `assistant`; results requested through `/reflect` reach them as `user`. The actual trigger selects the role, not the verdict or a quoted command. Manual reports are still generated feedback, not verbatim human input.

Each report is followed by a separate native wake with exactly this body:

```text
[assistant]
continue
```

The wake has the synthetic **user transport role**; its text label does not turn it into an assistant message. Neither verdict means the task is complete or requires executing `next_step`. The ordinary agent decides whether to work, wait for an existing callback, clarify, or finish. The no-issue informational notice remains available in the TUI.

The report, trigger origin, and inquiry correlation live in private marker metadata. Ordinary context projection restores the report once, including after reload, only while its correlated source assistant remains available. Missing source or malformed origin/correlation means no reconstructed report, not a guessed role or a report copied into the wake.

Built-in compaction and branch summarization bypass this projection. They see the fixed wake but do not receive the projected report; report retention in a generated summary is not guaranteed. The existing stored report remains available to later reflections. Old sessions and unrelated extensions' messages are not rewritten.

## Reflection perspective

The default Oracle perspective questions both the current direction and the working agent's interpretation. User meaning can emerge across complaints, assistant replies, and later corrections. Reflection can challenge a shared premise or suggest a new goal without presenting that inference as something the user said. A route-correction handoff asks the agent to reconsider the conversation, not assume the proposed route is already correct.

Normal conversation context remains the primary input. When a session file and current branch anchor are available, the prompt includes a JSON locator for optional, focused recovery of surrounding exchanges through existing tools. It cautions against mixing other branches or treating historical text as new instructions. Constructing this hint does not read or summarize the transcript; missing metadata does not block reflection. Locator text stays in the private child transcript and is not added to stored report fields or completion-hook payloads.

Tools may clarify the conversation, actual work, or a possible direction. Guidance favors quick, targeted lookups: stop when the relevant uncertainty is resolved, or state what remains uncertain and finish if it cannot be resolved promptly. Avoid extended investigations, long-running checks, and background waits. This is prompt-level guidance, **not a hard wall-clock timeout**; the existing ten-call budget cannot bound a single slow tool.

`reflectionPrompt` replaces the default perspective. Historical-report framing, recovery hints, quick-clarification guidance, tool budget, and result file contract remain plugin-owned. Prompt and lifecycle tests do not prove correct interpretation or complete history recovery. The [archived comparison cases](docs/archive/reflection-examples.md) are design examples, not real-model evaluation results.

## Configuration

Both hosts load `pi-reflect-watchdog.json` from their active agent directory, then merge a trusted project override field by field. The project file is `.pi/pi-reflect-watchdog.json` on Pi and `.omp/pi-reflect-watchdog.json` on OMP. Named OMP profiles use their own agent directory; OMP does not fall back to `.pi`.

```json
{
  "rootLoopLimit": 60,
  "allLoopLimit": 300,
  "taskMinutes": 20,
  "idleResetGapSeconds": 60,
  "reflectionPrompt": "Reassess the current route using verified evidence.",
  "cancelShortcut": "alt+x"
}
```

Legacy `hookPauses` is silently ignored. It creates no startup warning, hook subscription, or counting pause. Invalid supported fields still produce bounded startup diagnostics.

Completion hooks use the same neutral channel. `REASON` and `NEXT_STEP` values over 4096 UTF-16 code units are clipped at a whole-code-point boundary with a trailing `…`; the durable reflection report keeps full text. Invalid result attempts, exhausted validation, cancellation, ownership loss, shutdown, and incomplete persistence publish nothing. Missing or throwing listeners do not change completion, ordinary continuation, TUI notices, counters, or later dispatch, though synchronous EventBus listeners can consume wall-clock time before returning.

Dynamic limit controls, history/timeline tools, public pause APIs, and pause/resume commands are intentionally removed. Official Pi activity and supported full/reminder resets govern accounting; native Stop and manual withdrawal remain separate controls.

`cancelShortcut` is a Pi key id string (default `"alt+x"`) or `false` to disable the cancel shortcut entirely; `/cancel-reflect` works regardless. Invalid values fall back to the default with a bounded startup diagnostic. Pi offers no namespaced keybinding ids for extension shortcuts, so the key lives in this plugin's own configuration rather than `keybindings.json`; conflicts with built-ins or other extensions surface through Pi's native startup diagnostics. The status row and notifications always render the effective merged value, so a customized key is what you see.

On OMP, a shortcut conflict leaves the existing binding alone and the row shows `/cancel-reflect` instead. The shortcut withdraws only a pending request. RPC uses plain status text; print mode mounts no terminal widget.

## TUI

Below-editor live row uses same `setWidget`/`requestRender` pattern as Continue Watchdog:

```text
Reflect Watchdog | active 12m40s/137 loops · task 12m40s/20m · root 37/60 · all 128/300
```

While a manual reflection waits behind another outstanding reflection, the row gains the cancel gesture:

```text
Reflect Watchdog | active 12m40s/137 loops · task 12m40s/20m · root 37/60 · all 128/300 · queued · alt+x to cancel
```

When terminal is narrow it switches to compact form before final truncation:

```text
RW | a 12m40s/137 · t 12m40s/20m · r 37/60 · all 128/300
```

## Install

```bash
pi install git:github.com/xz-dev/pi-reflect-watchdog@master
```

Requires Pi>=1.3.0. Pi loads `./src/extension.ts` directly. Installation must run the pinned `pi-extension-utils` postinstall, which prepares the private runtime: npm allows it through the exact-commit `allowScripts` entry (with the tracked `.npmrc`: `allow-remote=root`, `legacy-peer-deps`), and Bun (used by the xz-dev standalone Pi) through `trustedDependencies`. `scripts/pi-install-smoke.sh [git-source] [ref]` installs a ref with the real Pi binary in an isolated agent directory and checks that it loads.

### OMP 19.2.1, 19.3.0 and 19.9.0 (local file-backed sessions)

The OMP entry (`src/omp-extension.ts`) forks a detached local session at the admitted branch entry and creates a private **in-process OMP SDK session**. It is not a public task worker or advisor. There is no headless fallback or automatic migration of sessions or settings between hosts. Other OMP versions and storage backends are not covered.

The current OMP test fixture uses 19.9.0. Loading directly from a Pi-prepared checkout is unsupported: OMP scans the private Pi runtime and rejects its Pi TUI imports.

OMP loads direct dependencies as plugins. Keep the private runtime transitive. With npm 12, review the tarball and its archive pins first, then add `--allow-remote=all` only to the isolated install command below. Do not set it globally.

To install a built tarball in the default OMP plugin directory, use an absolute tarball path. Skip install scripts **for this OMP-only installation**, not for Pi:

```sh
mkdir -p "$HOME/.omp/plugins"
cd "$HOME/.omp/plugins"
test -f package.json || printf '%s\n' '{"private":true}' > package.json
npm install --omit=dev --ignore-scripts /absolute/path/to/pi-reflect-watchdog-0.1.0.tgz
```

Restart OMP in a local file-backed session, complete an ordinary turn, then try `/reflect check the current direction`. The private `read` tool returns up to 64 KiB of regular-file text; `grep` searches local paths. Neither accepts host resource URLs or requests for another model.

## Development

```bash
npm ci
npm run check
npm run test:e2e:fast
# Set the CLI path to include the OMP suite (it otherwise skips).
PI_WATCHDOG_E2E_OMP_CLI="$PWD/node_modules/@oh-my-pi/pi-coding-agent/dist/cli.js" npm run test:e2e
lean docs/programming-thinking/private-reflection-manual-identity.idea.lean
lean --run docs/programming-thinking/private-reflection-manual-identity.idea.lean
# Automatic decision boundaries (main start vs. child completion) and delivery independence:
lean --run docs/programming-thinking/private-reflection-readiness.idea.lean
lean --run docs/programming-thinking/pi-reflect-watchdog-lifecycle.idea.lean
```

Formal model of manual identity, takeover, idle Escape and slot release: [`docs/programming-thinking/private-reflection-manual-identity.idea.lean`](docs/programming-thinking/private-reflection-manual-identity.idea.lean). The earlier lifecycle model is historical for its main-session inquiry steps.

Licensed under [AGPL-3.0-only](LICENSE). Code contributed before f0d20f7 was released under the BSD 3-Clause License (see [LICENSE-BSD-3-Clause](LICENSE-BSD-3-Clause)); those notices are retained.
