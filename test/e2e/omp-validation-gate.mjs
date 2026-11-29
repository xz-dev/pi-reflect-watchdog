import { existsSync } from "node:fs";
import { open, writeFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";

// Block the return of the actual designated-file read, not the validator or
// the publication callback. Other files (including the parent log) pass through.
export default async function validationGate(omp) {
	const dir = process.env.OMP_FIXTURE_SETUP_DIR;
	const handle = await open(path.join(dir, "probe"), "w");
	const proto = Object.getPrototypeOf(handle);
	await handle.close();
	const original = proto.readFile;
	let used = false;
	proto.readFile = async function (...args) {
		const data = await original.apply(this, args);
		if (
			used ||
			typeof data !== "string" ||
			!data.includes("held-validation-result")
		)
			return data;
		let value;
		try {
			value = JSON.parse(data);
		} catch {
			return data;
		}
		if (value?.reason !== "held-validation-result") return data;
		used = true;
		await writeFile(
			path.join(dir, "setup.jsonl"),
			JSON.stringify({ phase: "held", result: value.reason }) + "\n",
		);
		const deadline = Date.now() + 15000;
		while (!existsSync(path.join(dir, "release-setup"))) {
			if (Date.now() >= deadline)
				throw new Error("fixture validation gate timed out");
			await delay(10);
		}
		return data;
	};
	omp.on("session_shutdown", () => {
		proto.readFile = original;
	});
}
