import { isAgentLoopMessage } from "./branch-accounting.js";

type Entry = { id: string; type: string; message?: unknown };
function record(value: unknown): Record<string, unknown> | undefined {
	return typeof value === "object" && value !== null
		? (value as Record<string, unknown>)
		: undefined;
}
function calls(m: Record<string, unknown>) {
	if (!Array.isArray(m.content)) return [];
	return m.content
		.map(record)
		.filter((b) => b?.type === "toolCall")
		.map((b) => b?.id);
}
function sameIds(a: unknown[], b: unknown[]) {
	const ids = new Set(a);
	return (
		ids.size === a.length &&
		a.length === b.length &&
		new Set(b).size === b.length &&
		b.every((id) => typeof id === "string" && id.length > 0 && ids.has(id))
	);
}

/** Historical and live samples use the same batch rule. Keep all branch entries
 * for baseline/leaf lookup; only assistant IDs in this set contribute loops. */
export function ompCountableIds(branch: readonly Entry[]): Set<string> {
	const accepted = new Set<string>();
	let assistant: Entry | undefined;
	let wanted: unknown[] = [];
	let results: unknown[] = [];
	function finish() {
		if (assistant && sameIds(wanted, results)) accepted.add(assistant.id);
	}
	for (const entry of branch) {
		if (entry.type !== "message") continue;
		const msg = record(entry.message);
		if (msg?.role === "toolResult") {
			if (assistant) results.push(msg.toolCallId);
			continue;
		}
		finish();
		assistant = msg && isAgentLoopMessage(msg) ? entry : undefined;
		wanted = assistant && msg ? calls(msg) : [];
		results = [];
	}
	finish();
	return accepted;
}

/** The caller supplies the flushed active branch. Stable entry IDs, not response text or turn indices, feed the shared deduplicator. */
export function ompCompletionId(
	branch: readonly Entry[],
	message: unknown,
	results: readonly { toolCallId: string }[],
) {
	const live = record(message);
	if (!live || !isAgentLoopMessage(live) || typeof live.timestamp !== "number")
		return;
	const candidates = branch.flatMap((entry, i) => {
		const m = record(entry.message);
		return entry.type === "message" &&
			m?.role === "assistant" &&
			m.timestamp === live.timestamp &&
			m.responseId === live.responseId
			? [i]
			: [];
	});
	if (candidates.length !== 1) return;
	const index = candidates[0];
	const entry = branch[index];
	const persisted = record(entry.message);
	if (
		!persisted ||
		!isAgentLoopMessage(persisted) ||
		live.stopReason !== persisted.stopReason
	)
		return;
	const wanted = calls(live);
	if (
		!sameIds(wanted, calls(persisted)) ||
		!sameIds(
			wanted,
			results.map((r) => r.toolCallId),
		)
	)
		return;
	const actual: unknown[] = [];
	for (let i = index + 1; i < branch.length; i++) {
		if (branch[i].type !== "message") continue;
		const m = record(branch[i].message);
		if (m?.role !== "toolResult") break;
		actual.push(m.toolCallId);
	}
	return sameIds(wanted, actual) ? entry.id : undefined;
}
