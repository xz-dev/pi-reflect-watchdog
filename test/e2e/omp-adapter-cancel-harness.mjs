import { existsSync } from "node:fs";
import { opendir, writeFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";

// This fixture changes only the timing of a directory read. It does not
// observe input, start a child or abort anything on the watchdog's behalf.
export default async function holdDirectoryRead() {
	const target = process.env.PI_WATCHDOG_HELD_DIRECTORY;
	const probe = await opendir(target);
	const proto = Object.getPrototypeOf(probe);
	await probe.close();
	const iterate = proto[Symbol.asyncIterator];
	proto[Symbol.asyncIterator] = async function* () {
		if (this.path !== target) {
			yield* iterate.call(this);
			return;
		}
		for await (const entry of iterate.call(this)) {
			await writeFile(`${target}.entered`, entry.name);
			const deadline = Date.now() + 15000;
			while (!existsSync(`${target}.release`)) {
				if (Date.now() >= deadline) throw new Error("fixture gate timed out");
				await delay(10);
			}
			yield entry;
		}
	};
}
