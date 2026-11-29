import assert from "node:assert/strict";
import { join } from "node:path";
import test from "node:test";
import { loadWatchdogConfig } from "../src/config-files.js";
import { loadRuntimeConfig } from "../src/index.js";

test("loads global and trusted project configuration with independent reflectionPrompt precedence", async () => {
	const files = new Map([
		[
			join("/agent", "pi-reflect-watchdog.json"),
			JSON.stringify({
				rootLoopLimit: 120,
				reflectionPrompt: "global",
				hookPauses: [],
			}),
		],
		[
			join("/work", ".pi", "pi-reflect-watchdog.json"),
			JSON.stringify({
				allLoopLimit: 700,
				reflectionPrompt: "project",
				taskMinutes: 0,
				hookPauses: [{ pause: "work-paused", resume: "work-resumed" }],
			}),
		],
	]);
	const io = {
		readFile: async (path: string) => {
			const text = files.get(path);
			if (text === undefined)
				throw Object.assign(new Error("missing"), { code: "ENOENT" });
			return text;
		},
	};
	const trusted = await loadRuntimeConfig("/work", true, io, "/agent");
	assert.equal(trusted.config.rootLoopLimit, 120);
	assert.equal(trusted.config.allLoopLimit, 700);
	assert.equal(trusted.config.reflectionPrompt, "project");
	assert.deepEqual(trusted.diagnostics, [
		{
			source: "project",
			message: "taskMinutes must be a positive safe integer",
		},
	]);
	const untrusted = await loadRuntimeConfig("/work", false, io, "/agent");
	assert.equal(untrusted.config.allLoopLimit, 300);
	assert.deepEqual(untrusted.diagnostics, []);
});

test("malformed and inaccessible configuration stay bounded and nonfatal", async () => {
	const io = {
		readFile: async (path: string) => {
			if (path === "/agent/pi-reflect-watchdog.json") return "{ not json";
			throw Object.assign(new Error("E".repeat(500)), { code: "EACCES" });
		},
	};
	const loaded = await loadRuntimeConfig("/work", true, io, "/agent");
	assert.equal(loaded.diagnostics.length, 2);
	assert.ok(loaded.diagnostics.every((item) => item.message.length <= 240));
});

test("OMP layered settings skip the project layer when trust is denied", async () => {
	const profile = "/home/fixture/.omp/profiles/team/agent";
	const workspace = "/workspace";
	const seen: string[] = [];
	const io = {
		async readFile(file: string) {
			seen.push(file);
			return JSON.stringify({ rootLoopLimit: 91 });
		},
	};
	const config = await loadWatchdogConfig(
		workspace,
		false,
		profile,
		".omp",
		io,
	);
	assert.equal(config.config.rootLoopLimit, 91);
	assert.deepEqual(seen, [join(profile, "pi-reflect-watchdog.json")]);
});
