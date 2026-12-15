import {
	canonicalKeyId,
	type ExtensionAPI,
	type ExtensionContext,
	getAgentDir,
	type KeyId,
	SessionManager,
} from "@oh-my-pi/pi-coding-agent";
import { decodeInput } from "@oh-my-pi/pi-tui/driver/input/decoder";
import { stripControl } from "@oh-my-pi/pi-tui/text/sanitize";
import { truncate, visibleWidth, wrap } from "@oh-my-pi/pi-tui/text/width";
import { loadWatchdogConfig } from "./config-files.js";
import { ompCompletionId, ompCountableIds } from "./omp-completion.js";
import { captureOmpPrivateFork } from "./omp-private-runtime.js";
import { createHostWatchdog, type WatchdogHost } from "./watchdog.js";
import {
	formatCompactWidgetText,
	formatWidgetText,
	WIDGET_KEY,
	WIDGET_PLACEMENT,
} from "./widget-state.js";

// The coordinator uses the common Pi extension surface. Renderers and native
// lifecycle events stay on the OMP types because those interfaces diverged.
const ompContext = (ctx: Parameters<WatchdogHost["mountWidget"]>[0]) =>
	ctx as unknown as ExtensionContext;
const ompApi = (pi: Parameters<WatchdogHost["bindLifecycle"]>[0]) =>
	pi as unknown as ExtensionAPI;

const ompHost: WatchdogHost = {
	countableIds: ompCountableIds,
	isWatchdogCommandInput: (text) =>
		/^\/(?:reflect|cancel-reflect)(?:\s|$)/.test(text.trimStart()),
	loadConfig: (cwd, trusted) =>
		loadWatchdogConfig(cwd, trusted, getAgentDir(), ".omp"),
	capturePrivateFork(pi, ctx) {
		return captureOmpPrivateFork(
			ompContext(ctx),
			ompApi(pi).getThinkingLevel(),
		);
	},
	mountWidget(ctx, state) {
		let redraw: (() => void) | undefined;
		ompContext(ctx).ui.setWidget(
			WIDGET_KEY,
			(ui, theme) => {
				redraw = () => ui.requestRender();
				return {
					render(width) {
						const current = state();
						const full = stripControl(formatWidgetText(current));
						const text = truncate(
							visibleWidth(full) <= width
								? full
								: stripControl(formatCompactWidgetText(current)),
							Math.max(0, width),
							current.progress === undefined ? "..." : "",
						);
						return [
							current.progress === undefined
								? theme.fg("dim", text)
								: theme.bg("toolPendingBg", theme.fg("accent", text)),
						];
					},
				};
			},
			{ placement: WIDGET_PLACEMENT },
		);
		return () => redraw?.();
	},
	listenForEscape(ctx, onEscape, pendingShortcut, withdraw) {
		return ompContext(ctx).ui.onTerminalInput((input) => {
			const events = decodeInput(input, { kitty: true });
			const event = events[0];
			if (
				events.length !== 1 ||
				event.type !== "key" ||
				event.key.kind !== "press"
			)
				return;
			if (event.key.id === "escape")
				return onEscape() ? { consume: true } : undefined;
			const shortcut = pendingShortcut();
			if (shortcut && event.key.id === canonicalKeyId(shortcut.toLowerCase())) {
				withdraw();
				return { consume: true };
			}
		});
	},
	resolveCancelShortcut(pi, key, ctx) {
		const conflict = ompApi(pi).getShortcutConflict(key as KeyId);
		if (!conflict) return key;
		ctx.ui.notify(
			`Reflection shortcut is already bound (${conflict.kind}); use /cancel-reflect.`,
			"warning",
		);
		return false;
	},
	registerReportRenderer(pi, type, getReport) {
		ompApi(pi).registerMessageRenderer(type, (message, _options, theme) => {
			const report = getReport(message.details);
			if (report === undefined) return undefined;
			return {
				render: (width) =>
					wrap(stripControl(report), Math.max(1, width)).map((row) =>
						theme.bg("customMessageBg", row),
					),
			};
		});
	},
	// The trusted project config is read after OMP binds static shortcuts.
	// The session-scoped terminal listener above handles only a pending request.
	registerCancelShortcut() {},
	wrap,
	truncate,
	stripControls: stripControl,
	// User decision (packed-test evidence): OMP steering interrupts a parent's
	// interruptible wait mid-batch, so busy feedback queues behind earlier
	// follow-up work instead of steering at the next tool boundary.
	busyFeedbackDelivery: "followUp",
	persistResultEntries(ctx, append) {
		const manager = ompContext(ctx).sessionManager;
		if (
			!(manager instanceof SessionManager) ||
			manager.getSessionFile() === undefined
		)
			throw new Error("OMP reflection requires a persistent local session.");
		// OMP's file writer appends synchronously but latches errors instead of
		// throwing from appendEntry. Verify before exposing the hook, without
		// yielding between the currentness check, appends and durability fence.
		append();
		manager.flushSync();
	},
	bindLifecycle(pi, effects) {
		const host = ompApi(pi);
		// OMP emits terminal agent_end while prompt teardown can still make
		// isIdle() false. Observe the actual idle transition, not that event's
		// timestamp. Never turn an idle observation into a loop completion.
		let idleProbe: ReturnType<typeof setTimeout> | undefined;
		const stopProbe = () => {
			clearTimeout(idleProbe);
			idleProbe = undefined;
		};
		host.on("agent_start", stopProbe);
		host.on("session_shutdown", stopProbe);
		host.on("agent_end", (event, ctx) => {
			stopProbe();
			if (event.willContinue && !event.awaitingAsyncWork) return;
			const current = ctx as unknown as Parameters<typeof effects.settle>[0];
			const check = () => {
				idleProbe = undefined;
				if (!effects.isCurrent(current)) return;
				if (ctx.isIdle()) {
					effects.settle(current);
					return;
				}
				idleProbe = setTimeout(check, 25);
				idleProbe.unref();
			};
			check();
		});
		// Same main decision boundary as Pi: a real ordinary turn start. Idle
		// probes and turn_end completions only account; they never stand in.
		host.on("turn_start", (_event, ctx) =>
			effects.startTurn(
				ctx as unknown as Parameters<typeof effects.startTurn>[0],
			),
		);
		host.on("turn_end", async (event, ctx) => {
			const sharedContext = ctx as unknown as Parameters<
				typeof effects.completeTurn
			>[0];
			const manager = ctx.sessionManager;
			if (
				!effects.isCurrent(sharedContext) ||
				!(manager instanceof SessionManager) ||
				!manager.getSessionFile()
			)
				return;
			manager.flushSync();
			const id = ompCompletionId(
				manager.getBranch(),
				event.message,
				event.toolResults,
			);
			if (id !== undefined) await effects.completeTurn(sharedContext, id);
		});
		const shared = (ctx: ExtensionContext) =>
			ctx as unknown as Parameters<typeof effects.observe>[0];
		host.on("session_switch", (_e, ctx) => effects.replace(shared(ctx)));
		host.on("session_branch", (_e, ctx) => effects.replace(shared(ctx)));
		host.on("session_tree", (e, ctx) => {
			if (e.newLeafId !== e.oldLeafId) return effects.replace(shared(ctx));
		});
		// A before-compact handler forces OMP out of its native async compaction
		// paths, even when the handler returns nothing. Observe its actual events.
		host.on("auto_compaction_start", (_e, ctx) => effects.observe(shared(ctx)));
		host.on("session_compact", (_e, ctx) => effects.observe(shared(ctx)));
		host.on("auto_compaction_end", (_e, ctx) => effects.observe(shared(ctx)));
		host.on("session_before_branch", () => effects.revoke());
		host.on("session_before_switch", () => effects.revoke());
		host.on("session_before_tree", () => effects.revoke());
	},
};

export default function registerOmpWatchdog(pi: ExtensionAPI): void {
	createHostWatchdog(ompHost)(
		pi as unknown as Parameters<ReturnType<typeof createHostWatchdog>>[0],
	);
}
