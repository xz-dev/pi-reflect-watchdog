import { appendFileSync, existsSync } from "node:fs";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { SessionManager } from "@oh-my-pi/pi-coding-agent";

// Hold only the first detached manager after its file exists and before the
// adapter creates a model session. Observe the real close; never initiate it.
export default function setupGate(omp) {
	const dir = process.env.OMP_FIXTURE_SETUP_DIR;
	const log = (phase, manager) =>
		appendFileSync(
			path.join(dir, "setup.jsonl"),
			`${JSON.stringify({ phase, id: manager.getSessionId(), file: manager.getSessionFile() })}\n`,
		);
	let registry;
	if (process.env.OMP_FIXTURE_REMOVE_MODEL)
		omp.on("session_start", (_e, ctx) => {
			registry = ctx.modelRegistry;
		});
	const proto = SessionManager.prototype;
	const { flush, close } = proto;
	let held;
	proto.flush = async function (...args) {
		const result = await flush.apply(this, args);
		if (
			!held &&
			this.getSessionFile()?.includes("/forks/pi-reflect-watchdog/")
		) {
			held = this;
			log("held", this);
			const deadline = Date.now() + 15000;
			while (!existsSync(path.join(dir, "release-setup"))) {
				if (Date.now() >= deadline)
					throw new Error("fixture setup gate timed out");
				await delay(10);
			}
			if (registry) {
				await registry.refresh("offline");
				if (registry.find("alternate", "non-default-reflector"))
					throw new Error("fixture catalog still contains removed model");
				log("removed", this);
			}
		}
		return result;
	};
	proto.close = async function (...args) {
		const result = await close.apply(this, args);
		if (this === held) log("closed", this);
		return result;
	};
	omp.on("session_shutdown", () => {
		proto.flush = flush;
		proto.close = close;
	});
}
