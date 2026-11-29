import { appendFileSync, readFileSync } from "node:fs";
import path from "node:path";

export default function (omp) {
	omp.registerTool({
		name: "fixture_mark",
		label: "Fixture marker",
		description: "Emit one local test marker",
		parameters: omp.zod.object({ delay: omp.zod.number() }),
		async execute(_id, { delay }) {
			await new Promise((resolve) => setTimeout(resolve, delay));
			return { content: [{ type: "text", text: "fixture marker" }] };
		},
	});

	for (const type of [
		"session_start",
		"input",
		"agent_start",
		"turn_start",
		"tool_execution_end",
		"turn_end",
		"session_stop",
		"agent_end",
		"agent_settled",
		"auto_retry_start",
		"auto_retry_end",
		"session_before_compact",
		"session_compact",
		"auto_compaction_end",
		"session_before_branch",
		"session_branch",
		"session_before_switch",
		"session_switch",
	]) {
		omp.on(type, (event, ctx) => {
			const manager = ctx.sessionManager;
			const file = manager.getSessionFile();
			let disk = "";
			try {
				if (file) disk = readFileSync(file, "utf8");
			} catch (error) {
				if (error.code !== "ENOENT") throw error;
			}
			const branch = manager
				.getBranch()
				.filter((entry) => entry.type === "message")
				.map(({ id, message }) => ({
					id,
					persisted: disk.includes(`"id":"${id}"`),
					role: message.role,
					timestamp: message.timestamp,
					responseId: message.responseId,
					toolCallId: message.toolCallId,
					stopReason: message.stopReason,
				}));
			appendFileSync(
				path.join(ctx.cwd, "lifecycle-trace.jsonl"),
				`${JSON.stringify({
					type,
					idle: ctx.isIdle(),
					pending: ctx.hasPendingMessages(),
					session: manager.getSessionId(),
					file,
					source: event.source,
					turn: event.turnIndex,
					toolCallId: event.toolCallId,
					messageTimestamp: event.message?.timestamp,
					responseId: event.message?.responseId,
					stopReason: event.message?.stopReason,
					results: event.toolResults?.map((result) => result.toolCallId),
					branch,
				})}\n`,
			);
		});
	}
}
