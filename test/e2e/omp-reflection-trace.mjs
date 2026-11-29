import { appendFileSync, readFileSync } from "node:fs";
import path from "node:path";

const RESULT = "pi-reflect-watchdog:reflection";
const COMPLETED = `${RESULT}-completed`;
const CONTINUATION = "pi-reflect-watchdog:continuation";

export default function (omp) {
	if (process.env.OMP_TEST_VETO_BRANCH === "1")
		omp.on("session_before_branch", () => ({ cancel: true }));
	omp.registerCommand("fixture-earlier-follow-up", {
		description: "Queue a fixture message without steering the active batch",
		async handler() {
			omp.sendMessage(
				{
					customType: "fixture-earlier",
					content: "FIXTURE-EARLIER-FOLLOW-UP",
					display: false,
				},
				{ deliverAs: "followUp" },
			);
		},
	});
	omp.registerCommand("fixture-enroll-peer", {
		description:
			"Export the isolated fixture process domain for a participating peer",
		handler(_args, ctx) {
			const declaration = process.env.PI_EXTENSION_UTILS_PROCESS_DOMAIN;
			if (!declaration) throw new Error("fixture domain unavailable");
			appendFileSync(path.join(ctx.cwd, "fixture-domain"), declaration, {
				flag: "wx",
				mode: 0o600,
			});
		},
	});
	omp.on("session_before_compact", (event) => {
		if (event.customInstructions !== "fixture fixed compaction cut") return;
		const first = event.branchEntries.find(
			(e) =>
				e.type === "message" &&
				e.message.role === "user" &&
				JSON.stringify(e.message.content).includes("RETAINED-ANCHOR"),
		);
		if (!first) throw new Error("missing fixture compaction anchor");
		return {
			compaction: {
				summary: "FIXTURE-COMPACT-SUMMARY",
				firstKeptEntryId: first.id,
				tokensBefore: 100,
			},
		};
	});
	if (process.env.OMP_FIXTURE_ABORT_REPLAY === "1") {
		let sent = false;
		omp.on("message_end", (event, ctx) => {
			if (sent || event.message.stopReason !== "aborted") return;
			sent = true;
			const deadline = Date.now() + 5000;
			const send = () => {
				if (ctx.isIdle())
					void omp.sendUserMessage("SYNTHETIC-REPLAY").catch(() => {});
				else if (Date.now() < deadline) setTimeout(send, 20);
			};
			setTimeout(send, 20);
		});
	}
	let manager;
	let trace;
	omp.on("session_start", (_event, ctx) => {
		manager = ctx.sessionManager;
		trace = path.join(ctx.cwd, "reflection-trace.jsonl");
	});
	const record = (entry) => {
		if (trace) appendFileSync(trace, `${JSON.stringify(entry)}\n`);
	};
	omp.events.on("pi:semantic-hook:v1", (envelope) => {
		if (envelope?.name !== "reflection-completed") return;
		const file = manager?.getSessionFile();
		const visibleToReaders = file
			? readFileSync(file, "utf8")
					.split("\n")
					.filter(Boolean)
					.map((line) => JSON.parse(line))
					.filter(
						(entry) =>
							entry.type === "custom" &&
							[RESULT, COMPLETED].includes(entry.customType),
					)
					.map(({ customType }) => customType)
			: [];
		record({ type: "hook", visibleToReaders });
	});
	omp.on("message_start", ({ message }) => {
		if (message.role === "custom" && message.customType === CONTINUATION)
			record({ type: "continuation" });
	});
	omp.on("before_provider_request", () => record({ type: "main-request" }));
}
