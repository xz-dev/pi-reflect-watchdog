import { appendFileSync, existsSync } from "node:fs";
import path from "node:path";

// Observe the installed watchdog's coordinator directly, without issuing an
// input, forcing a refresh, or sampling RPC's last rendered status line.
export default function counterSampler(omp) {
	let timer;
	omp.on("session_start", (_event, ctx) => {
		const key = Symbol.for("pi-reflect-watchdog:process-domain:v4");
		const enabled = path.join(ctx.cwd, "sample-counters");
		const output = path.join(ctx.cwd, "counter-samples.jsonl");
		timer = setInterval(() => {
			if (!existsSync(enabled)) return;
			const counters = globalThis[key]?.counters();
			if (!counters) return;
			appendFileSync(
				output,
				JSON.stringify({
					at: performance.now(),
					idle: ctx.isIdle(),
					anyBusy: counters.anyBusy,
					activeMs: String(counters.activeMs.value),
					loops: String(counters.activeLoops.value),
				}) + "\n",
			);
		}, 100);
		timer.unref();
	});
	omp.on("session_shutdown", () => clearInterval(timer));
}
