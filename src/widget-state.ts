/** Shared presentation data and text for the below-editor status row. */

import type { ActivityStatus } from "./activity-types.js";
import { formatDuration } from "./duration.js";

export const WIDGET_KEY = "pi-reflect-watchdog";
export const WIDGET_PLACEMENT = "belowEditor";

export interface WidgetTheme {
	fg(color: string, text: string): string;
	bg(color: string, text: string): string;
}

export interface WidgetState {
	activity: ActivityStatus;
	taskElapsedMs: number;
	taskMinutes: number;
	rootLoops: number;
	rootLoopLimit: number;
	allLoops: number;
	allLoopLimit: number;
	cooldownRemainingLoops?: number;
	cooldownRemainingMs?: number;
	/** Set while a manual reflection is queued: effective cancel key or /cancel-reflect. */
	queuedCancelLabel?: string;
	progress?: {
		stage:
			| "preparing"
			| "waiting for model"
			| "tools"
			| "validating"
			| "correcting"
			| "publishing"
			| "cancelling";
		elapsedMs: number;
		attempt?: number;
		attemptLimit: number;
		tools?: readonly string[];
		/** Content-free live stream: latest output kind + chars streamed
		 * in the current private response. Never carries delta text. */
		stream?: { kind: string; count: number };
	};
}

const STREAM_FRAMES = "⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏";

/** Shared content-free stream label; must match Continue's format. */
function formatStreamLabel(stream: { kind: string; count: number }): string {
	const count =
		stream.count < 1000
			? `${stream.count}`
			: `${(stream.count / 1000).toFixed(1)}k`;
	return `${stream.kind} ${STREAM_FRAMES[Math.floor(stream.count / 24) % STREAM_FRAMES.length]} ${count}`;
}

function formatProgress(
	progress: NonNullable<WidgetState["progress"]>,
): string {
	const stage =
		progress.stage === "tools"
			? `tools: ${progress.tools?.join(", ") ?? ""}`
			: progress.stream !== undefined &&
					(progress.stage === "waiting for model" ||
						progress.stage === "correcting")
				? progress.stage === "correcting"
					? `correcting · ${formatStreamLabel(progress.stream)}`
					: formatStreamLabel(progress.stream)
				: progress.stage;
	return (
		stage +
		` · ${formatDuration(progress.elapsedMs)}` +
		(progress.attempt === undefined
			? ""
			: ` · ${progress.attempt}/${progress.attemptLimit}`)
	);
}

function formatCooldown({
	cooldownRemainingLoops: loops,
	cooldownRemainingMs: remainingMs,
}: WidgetState): string {
	if (loops === undefined) return "";
	if (remainingMs !== undefined)
		return ` (${loops} loops | ${formatDuration(remainingMs)} disable)`;
	return loops > 0 ? ` (${loops} loops disable)` : "";
}

export function formatWidgetText(state: WidgetState): string {
	return (
		`Reflect Watchdog${state.progress === undefined ? "" : ` | ${formatProgress(state.progress)}`}${formatCooldown(state)}` +
		` | active ${formatDuration(state.activity.elapsedMs)}/${state.activity.loops} loops` +
		` · task ${formatDuration(state.taskElapsedMs)}/${state.taskMinutes}m` +
		` · root ${state.rootLoops}/${state.rootLoopLimit}` +
		` · all ${state.allLoops}/${state.allLoopLimit}` +
		(state.queuedCancelLabel !== undefined
			? ` · queued · ${state.queuedCancelLabel} to cancel`
			: "")
	);
}

export function formatCompactWidgetText(state: WidgetState): string {
	return (
		`RW${state.progress === undefined ? "" : ` | ${formatProgress(state.progress)}`}${formatCooldown(state)}` +
		` | a ${formatDuration(state.activity.elapsedMs)}/${state.activity.loops}` +
		` · t ${formatDuration(state.taskElapsedMs)}/${state.taskMinutes}m` +
		` · r ${state.rootLoops}/${state.rootLoopLimit}` +
		` · all ${state.allLoops}/${state.allLoopLimit}` +
		(state.queuedCancelLabel !== undefined
			? ` · q ${state.queuedCancelLabel}`
			: "")
	);
}
