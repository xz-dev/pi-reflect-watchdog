import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import {
	Box,
	Key,
	type KeyId,
	matchesKey,
	stripTerminalSequences,
	Text,
	truncateToWidth,
	wrapTextWithAnsi,
} from "@earendil-works/pi-tui";
import { isAgentLoopMessage } from "./branch-accounting.js";
import { loadRuntimeConfig } from "./config-loader.js";
import {
	createHostWatchdog,
	type RuntimeServices,
	type WatchdogExtensionOptions,
	type WatchdogHost,
} from "./watchdog.js";
import {
	createWatchdogWidget,
	WIDGET_KEY,
	WIDGET_PLACEMENT,
} from "./widget.js";

export {
	isAgentLoopMessage,
	type RuntimeServices,
	reflectCooldownLoops,
	reflectCooldownState,
	type WatchdogExtensionOptions,
} from "./watchdog.js";

const piHost: WatchdogHost = {
	loadConfig: loadRuntimeConfig,
	// Pi's extension loader must own this import so it transpiles the runtime.
	async createPrivateRuntime() {
		const runtime = await import(
			"private-inquiry-subagents-runtime/watchdog-runtime"
		);
		return runtime.createWatchdogRuntime();
	},
	mountWidget(ctx, state) {
		let view: { requestRender(): void } | undefined;
		ctx.ui.setWidget(
			WIDGET_KEY,
			(tui, theme) => {
				view = tui;
				return createWatchdogWidget(theme, state);
			},
			{ placement: WIDGET_PLACEMENT },
		);
		return () => view?.requestRender();
	},
	listenForEscape(ctx, onEscape) {
		return ctx.ui.onTerminalInput((data) =>
			matchesKey(data, Key.escape) && onEscape()
				? { consume: true }
				: undefined,
		);
	},
	registerReportRenderer(pi, type, getReport) {
		pi.registerMessageRenderer(type, (message, { outputPad }, theme) => {
			const report = getReport(message.details);
			if (report === undefined) return undefined;
			const box = new Box(outputPad, 1, (text) =>
				theme.bg("customMessageBg", text),
			);
			box.addChild(new Text(report, 0, 0));
			return box;
		});
	},
	registerCancelShortcut(pi, key, handler) {
		pi.registerShortcut(key as KeyId, {
			description: "Cancel queued reflection (pi-reflect-watchdog)",
			handler,
		});
	},
	wrap: wrapTextWithAnsi,
	truncate: truncateToWidth,
	stripControls: stripTerminalSequences,
	bindLifecycle(pi, effects) {
		pi.on("session_tree", async (event, ctx) => {
			if (effects.isCurrent(ctx) && event.newLeafId !== event.oldLeafId)
				await effects.replace(ctx);
		});
		pi.on("session_before_compact", (_event, ctx) => effects.observe(ctx));
		pi.on("session_compact_failed", (_event, ctx) => effects.observe(ctx));
		pi.on("session_compact", (_event, ctx) => effects.observe(ctx));
		pi.on("session_before_switch", () => effects.revoke());
		pi.on("session_before_fork", () => effects.revoke());
		pi.on("session_before_tree", () => effects.revoke());
		pi.on("before_agent_start", (event, ctx) => {
			if (event.messageType === "user") effects.onUserPrompt(ctx);
		});
		// Main-originated automatic reflection is decided only here, at a real
		// ordinary turn start (including the one after a tool batch).
		pi.on("turn_start", (_event, ctx) => effects.startTurn(ctx));
		pi.on("turn_end", async (event, ctx) => {
			if (!effects.isCurrent(ctx) || !isAgentLoopMessage(event.message)) return;
			const branch = ctx.sessionManager.getBranch();
			if (
				typeof event.messageEntryId !== "string" ||
				!Array.isArray(event.toolResultEntryIds) ||
				!event.toolResultEntryIds.every((id) =>
					branch.some(
						(entry) =>
							entry.id === id &&
							entry.type === "message" &&
							entry.message.role === "toolResult",
					),
				)
			)
				return;
			await effects.completeTurn(ctx, event.messageEntryId);
		});
		pi.on("agent_end", () => {});
		pi.on("agent_settled", (_event, ctx) => effects.settle(ctx));
	},
};

export function createWatchdogExtension(
	overrides?: Partial<RuntimeServices> | WatchdogExtensionOptions,
): (pi: ExtensionAPI) => void {
	return createHostWatchdog(piHost, overrides);
}

export default function registerWatchdogExtension(pi: ExtensionAPI): void {
	createWatchdogExtension()(pi);
}
