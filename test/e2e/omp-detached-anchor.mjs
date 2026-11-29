// Loaded by the stock OMP CLI so this exercises the bundled SDK, not a second copy.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createAgentSession, SessionManager } from "@oh-my-pi/pi-coding-agent";

function snapshot(manager) {
	return {
		id: manager.getSessionId(),
		file: manager.getSessionFile(),
		leaf: manager.getLeafId(),
	};
}

function branchText(manager) {
	return JSON.stringify(
		manager.getBranch().filter((entry) => entry.type === "message"),
	);
}

async function exercise(ctx) {
	const dir = path.resolve(ctx.cwd, "private-fixture");
	await mkdir(dir);
	const options = {
		cwd: ctx.cwd,
		model: ctx.model,
		modelRegistry: ctx.modelRegistry,
		disableExtensionDiscovery: true,
		restrictToolNames: true,
		toolNames: [],
		cacheWarming: "off",
		disableModelFallback: true,
	};
	const manager = SessionManager.create(ctx.cwd);
	const { session: parent } = await createAgentSession({
		...options,
		sessionManager: manager,
	});
	try {
		assert.equal(await parent.prompt("P-anchor"), true);
		await manager.flush();
		const anchor = snapshot(manager);
		assert.ok(anchor.leaf);
		assert.ok(anchor.file);

		assert.equal(await parent.prompt("P-after"), true);
		await manager.flush();
		const success = await branch("success", async (child, detached) => {
			const started = Promise.withResolvers();
			const unsubscribe = child.subscribe((event) => {
				if (event.type === "message_update") started.resolve();
			});
			try {
				const pending = child.prompt("C-private");
				await Promise.race([started.promise, pending]);
				assert.equal(await parent.prompt("P-while-private"), true);
				assert.equal(await pending, true);
				assert.match(branchText(detached), /C-private/);
				assert.doesNotMatch(branchText(detached), /P-after|P-while-private/);
			} finally {
				unsubscribe();
			}
		});

		const cancelled = await branch("cancel", async (child, detached) => {
			const started = Promise.withResolvers();
			const unsubscribe = child.subscribe((event) => {
				if (event.type === "message_update") started.resolve();
			});
			try {
				const pending = child.prompt("C-cancel");
				await Promise.race([started.promise, pending]);
				await child.abort({ reason: "fixture cancelled" });
				await pending;
				assert.ok(
					detached
						.getBranch()
						.some((entry) => entry.message?.stopReason === "aborted"),
				);
			} finally {
				unsubscribe();
			}
		});
		assert.equal(await parent.prompt("P-after-cancel"), true);

		const failed = await branch("setup-failure");
		assert.equal(await parent.prompt("P-after-failure"), true);
		await manager.flush();
		const final = snapshot(manager);
		assert.equal(final.id, anchor.id);
		assert.equal(final.file, anchor.file);
		assert.notEqual(final.leaf, anchor.leaf);
		assert.match(branchText(manager), /P-after-failure/);
		assert.doesNotMatch(branchText(manager), /C-private|C-cancel/);
		const persisted = await readFile(anchor.file, "utf8");
		assert.match(persisted, /P-after-failure/);
		assert.doesNotMatch(persisted, /C-private|C-cancel/);
		return { anchor, final, success, cancelled, failed };

		async function branch(kind, verify) {
			const before = snapshot(manager);
			const detached = await SessionManager.open(anchor.file, dir, undefined, {
				throwIfMissing: true,
				suppressBreadcrumb: true,
			});
			let child;
			try {
				assert.equal(detached.getSessionId(), anchor.id);
				assert.ok(
					detached.getBranch().some((entry) => entry.id === anchor.leaf),
				);
				assert.ok(detached.createBranchedSession(anchor.leaf));
				const fork = snapshot(detached);
				assert.notEqual(fork.id, anchor.id);
				assert.notEqual(fork.file, anchor.file);
				assert.notEqual(fork.id, undefined);
				assert.equal(fork.leaf, anchor.leaf);
				assert.match(branchText(detached), /P-anchor/);
				assert.doesNotMatch(branchText(detached), /P-after|P-while-private/);
				assert.deepEqual(snapshot(manager), before);
				const childOptions = { ...options, sessionManager: detached };
				if (kind === "setup-failure") {
					await assert.rejects(
						createAgentSession({
							...childOptions,
							systemPromptTemplate: "fixture",
							customSystemPrompt: "conflict",
						}),
						/cannot be combined/,
					);
				} else {
					({ session: child } = await createAgentSession(childOptions));
					await verify(child, detached);
				}
				return fork;
			} finally {
				if (child) await child.dispose();
				else await detached.close();
				assert.equal(manager.getSessionId(), before.id);
				assert.equal(manager.getSessionFile(), before.file);
			}
		}
	} finally {
		await parent.dispose();
	}
}

export default function (omp) {
	omp.on("session_start", async (_event, ctx) => {
		const report = path.resolve(ctx.cwd, "detached-anchor-report.json");
		try {
			await writeFile(report, JSON.stringify(await exercise(ctx)));
		} catch (error) {
			await writeFile(
				report,
				JSON.stringify({ error: error.stack ?? String(error) }),
			);
		}
	});
}
