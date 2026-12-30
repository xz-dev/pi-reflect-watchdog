import assert from "node:assert/strict";
import {
	access,
	mkdir,
	mkdtemp,
	readdir,
	readFile,
	rm,
	writeFile,
} from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
	isPrivateReflectionRequest,
	reflectionResponse,
	requestText,
	startFakeProvider,
	toolCallResponse,
} from "../../scripts/e2e/fake-provider.mjs";
import {
	CleanupManager,
	ROOT,
	RpcPi,
	runBoundedProcess,
} from "../../scripts/e2e/harness.mjs";

import { TmuxPi } from "../../scripts/e2e/tmux.mjs";

const manifest = JSON.parse(
	await readFile(path.join(ROOT, "package.json"), "utf8"),
);
const OMP_VERSION = manifest.devDependencies["@oh-my-pi/pi-coding-agent"];
// Point at dist/cli.js from a local install matching the pinned dev dependency.
const ompCli = process.env.PI_WATCHDOG_E2E_OMP_CLI;
const requiresOmp = ompCli
	? false
	: "Set PI_WATCHDOG_E2E_OMP_CLI to the pinned OMP dist/cli.js";
const model = "fixture/watchdog-fixture";

async function setup(t, responsePlan) {
	const base = await mkdtemp("/var/tmp/pi-reflect-watchdog-omp-");
	const cleanup = new CleanupManager();
	cleanup.add(() =>
		rm(base, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 }),
	);
	t.after(() => cleanup.run());
	const home = path.join(base, "home");
	const agentDir = path.join(home, ".omp", "agent");
	const cwd = path.join(base, "workspace");
	await mkdir(agentDir, { recursive: true });
	await mkdir(cwd);
	await writeFile(
		path.join(agentDir, "config.yml"),
		"compaction:\n  keepRecentTokens: 1\n",
	);
	const provider = await startFakeProvider({ responsePlan });
	cleanup.add(provider.close);
	await writeFile(
		path.join(agentDir, "models.yml"),
		`providers:
  fixture:
    baseUrl: ${provider.baseUrl}
    api: openai-completions
    apiKey: local-test-key
    models:
      - id: watchdog-fixture
        name: Watchdog Fixture
        reasoning: false
        input: [text]
        cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }
        contextWindow: 100000
        maxTokens: 1024
  alternate:
    baseUrl: ${provider.baseUrl}
    api: openai-completions
    apiKey: alternate-local-test-key
    models:
      - id: non-default-reflector
        name: Non-default reflector
        reasoning: true
        input: [text]
        cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }
        contextWindow: 100000
        maxTokens: 1024
`,
	);
	const env = {
		PATH: process.env.PATH,
		HOME: home,
		XDG_CACHE_HOME: path.join(home, "cache"),
		XDG_CONFIG_HOME: path.join(home, "config"),
		XDG_DATA_HOME: path.join(home, "data"),
		XDG_STATE_HOME: path.join(home, "state"),
		PI_CODING_AGENT_DIR: agentDir,
		NO_COLOR: "1",
	};
	async function run(...args) {
		const result = await runBoundedProcess(
			"bun",
			[path.resolve(ompCli), ...args],
			{
				cwd,
				env,
				timeoutMs: 30_000,
			},
		);
		assert.ifError(result.error);
		assert.equal(result.timedOut, false, result.stderr);
		assert.equal(result.status, 0, result.stderr);
		return result;
	}
	return { base, cleanup, cwd, env, provider, run };
}

function startRpc({ cleanup, cwd, env }, args = [], ui = false) {
	const rpc = new RpcPi({
		cwd,
		env,
		// OMP's Bun stdin reader needs a pipe, not Node spawn's Unix socketpair.
		executable: "sh",
		launcherArgs: [
			"-c",
			'cat | "$@"',
			"omp-rpc",
			"bun",
			path.resolve(ompCli),
			"--model",
			model,
			"--offline",
			"--no-title",
			"--mode",
			"rpc",
			...(ui ? [] : ["--no-ui"]),
			...args,
		],
	});
	cleanup.add(() => rpc.close());
	return rpc;
}

async function installOmpArtifact(fixture) {
	let artifact = process.env.PI_WATCHDOG_E2E_TARBALL;
	if (!artifact) {
		const result = await runBoundedProcess(
			process.execPath,
			["scripts/pack.mjs", fixture.base],
			{ cwd: ROOT },
		);
		assert.equal(result.status, 0, result.stderr);
		artifact = result.stdout.trim();
	}
	const plugins = path.join(fixture.env.HOME, ".omp", "plugins");
	await mkdir(plugins);
	await writeFile(path.join(plugins, "package.json"), '{"private":true}\n');
	// Keep the OMP process isolated; only the installer needs Git transport
	// (including a test runner's command-scoped config for unpublished pins).
	const gitEnv = Object.fromEntries(
		Object.entries(process.env).filter(
			([key]) =>
				key === "SSH_AUTH_SOCK" ||
				key === "GIT_ALLOW_PROTOCOL" ||
				key === "GIT_CONFIG_COUNT" ||
				/^GIT_CONFIG_(KEY|VALUE)_\d+$/.test(key),
		),
	);
	const installed = await runBoundedProcess(
		"npm",
		[
			"install",
			"--omit=dev",
			"--ignore-scripts",
			"--no-audit",
			"--no-fund",
			path.resolve(artifact),
		],
		{ cwd: plugins, env: { ...fixture.env, ...gitEnv }, timeoutMs: 120_000 },
	);
	assert.equal(installed.status, 0, installed.stderr);
	await assert.rejects(
		access(
			path.join(plugins, "node_modules", "@earendil-works", "pi-coding-agent"),
		),
		{ code: "ENOENT" },
	);
}

test("packed watchdog registers only its OMP entry without the Pi CLI peer", {
	skip: requiresOmp,
}, async (t) => {
	const fixture = await setup(t);
	await installOmpArtifact(fixture);
	const rpc = startRpc(fixture);
	const { message } = await rpc.waitFor(
		(event) => event.type === "available_commands_update",
	);
	const ours = message.commands.filter(
		({ name }) => name === "reflect" || name === "cancel-reflect",
	);
	assert.deepEqual(ours.map(({ name }) => name).sort(), [
		"cancel-reflect",
		"reflect",
	]);
	assert.ok(ours.every(({ source }) => source === "extension"));
	assert.doesNotMatch(rpc.stderr, /Failed to load extension/);
});

test("packed OMP manual reflection durably publishes one guarded SDK result and one continuation", {
	skip: requiresOmp,
}, async (t) => {
	let privateRequests = 0;
	const fixture = await setup(t, ({ request }) => {
		if (!isPrivateReflectionRequest(request))
			return { chunks: [{ content: "ordinary fixture" }] };
		// Never feed a looping SDK child another write. The exact-count
		// assertion below makes a spurious acknowledgement a test failure.
		if (++privateRequests !== 1)
			return { chunks: [{ content: "unexpected extra private request" }] };
		return reflectionResponse(
			{
				type: "NO_ISSUE",
				reason: "OMP-fixture-verdict",
				done: "checked",
				current_step: "read",
				next_step: "continue",
			},
			request,
		);
	});
	await installOmpArtifact(fixture);
	const rpc = startRpc(
		fixture,
		[
			"-e",
			fileURLToPath(new URL("./omp-reflection-trace.mjs", import.meta.url)),
		],
		true,
	);
	await rpc.waitFor(
		(event) =>
			event.type === "available_commands_update" &&
			event.commands.some(({ name }) => name === "reflect"),
	);
	assert.equal(
		(await rpc.request({ type: "set_cache_warming", mode: "off" })).success,
		true,
	);
	assert.equal(
		(await rpc.request({ type: "prompt", message: "OMP-fixture-anchor" }))
			.success,
		true,
	);
	await rpc.waitFor(
		(event) => event.type === "agent_end" && event.isTerminal !== false,
	);
	assert.equal(
		(
			await rpc.request({
				type: "set_model",
				provider: "alternate",
				modelId: "non-default-reflector",
			})
		).success,
		true,
	);
	assert.equal(
		(await rpc.request({ type: "set_thinking_level", level: "high" })).success,
		true,
	);
	const state = await rpc.request({ type: "get_state" });
	assert.equal(state.success, true);
	assert.equal(state.data.thinkingLevel, "high");
	const after = performance.now();
	assert.equal(
		(
			await rpc.request({
				type: "prompt",
				message: "/reflect OMP-fixture-supplement",
			})
		).success,
		true,
	);
	const { message } = await rpc.waitFor(
		(event, at) =>
			at >= after &&
			((event.type === "agent_end" && event.isTerminal !== false) ||
				(event.method === "notify" &&
					/^Reflection (failed|unavailable|could not)/.test(event.message))),
		30_000,
	);
	assert.equal(message.type, "agent_end", JSON.stringify(message));
	const trace = (
		await readFile(path.join(fixture.cwd, "reflection-trace.jsonl"), "utf8")
	)
		.trim()
		.split("\n")
		.map((line) => JSON.parse(line));
	assert.deepEqual(trace.slice(0, 2), [
		{ type: "main-request" },
		{
			type: "hook",
			visibleToReaders: [
				"pi-reflect-watchdog:reflection",
				"pi-reflect-watchdog:reflection-completed",
			],
		},
	]);
	// OMP can notify message_start after preparing the provider request.
	// The provider body's report, not notification order, proves delivery.
	assert.deepEqual(
		trace
			.slice(2)
			.map(({ type }) => type)
			.sort(),
		["continuation", "main-request"],
	);
	// OMP 19.9 probes the alternate model's thinking levels on selection.
	const requests = fixture.provider.requests.filter(
		({ body }) =>
			!(
				body.model === "non-default-reflector" &&
				body.tools === undefined &&
				body.messages.length === 1 &&
				body.messages[0].role === "user" &&
				body.messages[0].content ===
					"What is 17 times 23? Answer with only the number.\n"
			),
	);
	const [baseline, child, wake] = requests;
	assert.equal(requests.length, 3);
	assert.match(requestText(child), /OMP-fixture-anchor/);
	assert.match(requestText(child), /OMP-fixture-supplement/);
	assert.equal(baseline.body.model, "watchdog-fixture");
	assert.equal(child.body.model, "non-default-reflector");
	assert.equal(child.body.reasoning_effort, "high");
	assert.equal(wake.body.reasoning_effort, child.body.reasoning_effort);
	assert.ok(
		wake.body.messages.some(
			(entry) =>
				entry.role === "user" &&
				JSON.stringify(entry.content).includes("OMP-fixture-verdict"),
		),
	);
	assert.equal(isPrivateReflectionRequest(wake), false);
	assert.equal(
		requestText(wake).includes("[Plugin-generated reflection context]"),
		false,
	);
	const resumed = await rpc.request({ type: "get_state" });
	assert.equal(resumed.data.sessionFile, state.data.sessionFile);
	assert.equal(resumed.data.sessionId, state.data.sessionId);
});

test("packed OMP child respects compaction and folds earlier private reports into its actual request", {
	skip: requiresOmp,
}, async (t) => {
	let privateCount = 0;
	const fixture = await setup(t, ({ request }) =>
		isPrivateReflectionRequest(request)
			? reflectionResponse(
					{
						type: "NO_ISSUE",
						reason: `FOLDED-REPORT-${++privateCount}`,
						done: "checked",
						current_step: "read",
						next_step: "continue",
					},
					request,
				)
			: { chunks: [{ content: "ordinary fixture reply" }] },
	);
	await installOmpArtifact(fixture);
	const rpc = startRpc(
		fixture,
		[
			"-e",
			fileURLToPath(new URL("./omp-reflection-trace.mjs", import.meta.url)),
		],
		true,
	);
	await rpc.waitFor(
		(e) =>
			e.type === "available_commands_update" &&
			e.commands.some((c) => c.name === "reflect"),
	);
	async function command(type, args) {
		const res = await rpc.request({ type, ...args });
		assert.equal(res.success, true, JSON.stringify(res));
		return res.data;
	}
	async function turn(message) {
		const after = performance.now();
		await command("prompt", { message });
		await rpc.waitFor(
			(e, at) =>
				at >= after && e.type === "agent_end" && e.isTerminal !== false,
		);
	}
	await command("set_cache_warming", { mode: "off" });
	await command("set_auto_compaction", { enabled: false });
	await turn("EXCLUDED-BY-COMPACTION");
	await turn("RETAINED-ANCHOR");
	await command("compact", {
		customInstructions: "fixture fixed compaction cut",
	});
	await turn("/reflect FIRST-PRIVATE-SUPPLEMENT");
	await turn("/reflect SECOND-PRIVATE-SUPPLEMENT");
	const inquiries = fixture.provider.requests.filter(
		isPrivateReflectionRequest,
	);
	assert.equal(inquiries.length, 2);
	for (const r of inquiries) {
		assert.match(requestText(r), /FIXTURE-COMPACT-SUMMARY/);
		assert.match(requestText(r), /RETAINED-ANCHOR/);
		assert.doesNotMatch(requestText(r), /EXCLUDED-BY-COMPACTION/);
	}
	// The normal parent transcript retains the handoff. Separately, the new
	// inquiry labels that report as fallible history, not a current instruction.
	const promptText = requestText({
		body: { messages: inquiries[1].body.messages.slice(-1) },
	});
	assert.match(
		promptText,
		/Earlier assistant reflection \(fallible historical analysis[^\n]*\):[\s\S]*Reason: FOLDED-REPORT-1/,
	);
	assert.match(promptText, /User supplement: SECOND-PRIVATE-SUPPLEMENT/);
	assert.equal(
		(promptText.match(/<private_inquiry_result_file>/g) ?? []).length,
		1,
	);
});

test("packed OMP restores history without replay, and neither provider failure nor prose publishes feedback", {
	skip: requiresOmp,
}, async (t) => {
	let mode = "valid";
	const fixture = await setup(t, ({ request }) => {
		if (!isPrivateReflectionRequest(request))
			return { chunks: [{ content: "ordinary reply" }] };
		if (mode === "error")
			return {
				httpError: { status: 400, message: "synthetic nonretryable error" },
			};
		if (mode === "prose")
			return { chunks: [{ content: "PRIVATE-PROSE-IS-NOT-A-RESULT" }] };
		return reflectionResponse(
			{
				type: "NO_ISSUE",
				reason: "durable-first-verdict",
				done: "checked",
				current_step: "read",
				next_step: "continue",
			},
			request,
		);
	});
	await installOmpArtifact(fixture);
	async function launch(extra = []) {
		const rpc = startRpc(
			fixture,
			[
				"-e",
				fileURLToPath(new URL("./omp-reflection-trace.mjs", import.meta.url)),
				...extra,
			],
			true,
		);
		await rpc.waitFor(
			(e) =>
				e.type === "available_commands_update" &&
				e.commands.some((c) => c.name === "reflect"),
		);
		assert.ok(
			(await rpc.request({ type: "set_cache_warming", mode: "off" })).success,
		);
		return rpc;
	}
	async function turn(rpc, message) {
		const at = performance.now();
		assert.ok((await rpc.request({ type: "prompt", message })).success);
		await rpc.waitFor(
			(e, time) =>
				time >= at && e.type === "agent_end" && e.isTerminal !== false,
		);
	}
	const first = await launch();
	await turn(first, "reload anchor");
	await turn(first, "/reflect accepted");
	const { sessionFile, sessionId } = (
		await first.request({ type: "get_state" })
	).data;
	await first.close();
	const rpc = await launch(["--session", sessionFile]);
	assert.equal(
		(await rpc.request({ type: "get_state" })).data.sessionId,
		sessionId,
	);
	await turn(rpc, "ordinary turn after reopening");
	const mainRequests = () =>
		fixture.provider.requests.filter((r) => !isPrivateReflectionRequest(r));
	assert.equal(mainRequests().length, 3);
	assert.match(requestText(mainRequests()[2]), /durable-first-verdict/);
	for (const outcome of ["error", "prose"]) {
		mode = outcome;
		const at = performance.now();
		assert.ok(
			(await rpc.request({ type: "prompt", message: `/reflect ${outcome}` }))
				.success,
		);
		await rpc.waitFor(
			(e, time) =>
				time >= at &&
				e.method === "notify" &&
				/^Reflection failed/.test(e.message),
			25000,
		);
	}
	const trace = (
		await readFile(path.join(fixture.cwd, "reflection-trace.jsonl"), "utf8")
	)
		.trim()
		.split("\n")
		.map((s) => JSON.parse(s));
	assert.equal(trace.filter((e) => e.type === "hook").length, 1);
	assert.equal(trace.filter((e) => e.type === "continuation").length, 1);
	assert.equal(mainRequests().length, 3);
	const transcript = await readFile(sessionFile, "utf8");
	assert.doesNotMatch(transcript, /PRIVATE-PROSE-IS-NOT-A-RESULT/);
	const entries = transcript
		.trim()
		.split("\n")
		.map((s) => JSON.parse(s));
	assert.equal(
		entries.filter((e) => e.customType === "pi-reflect-watchdog:reflection")
			.length,
		1,
	);
	assert.equal(
		entries.filter(
			(e) => e.customType === "pi-reflect-watchdog:reflection-completed",
		).length,
		1,
	);
});

test("packed OMP rejects mixed and over-budget evidence without spending the result write", {
	skip: requiresOmp,
}, async (t) => {
	let step = 0;
	let forbiddenFile;
	const evidenceCalls = [
		...Array.from({ length: 7 }, (_, i) => ({
			name: "read",
			args: { path: `evidence-${i}.txt` },
		})),
		{
			name: "grep",
			args: { pattern: "allowed-evidence-7", path: "evidence-7.txt" },
		},
		{ name: "ls", args: { path: "." } },
		{ name: "find", args: { pattern: "evidence-9.txt" } },
	];
	const fixture = await setup(t, ({ request }) => {
		if (!isPrivateReflectionRequest(request))
			return { chunks: [{ content: "ordinary fixture" }] };
		switch (step++) {
			case 0:
				return toolCallResponse(
					[
						{
							name: "write",
							args: { path: forbiddenFile, content: "must not be written" },
						},
						{ name: "read", args: { path: "forbidden-read.txt" } },
						{ name: "bash", args: { command: "printf forbidden" } },
					],
					"mixed",
				);
			case 1:
				return toolCallResponse(evidenceCalls, "allowed");
			case 2:
				return toolCallResponse(
					[{ name: "read", args: { path: "forbidden-read.txt" } }],
					"over-budget",
				);
			case 3:
			case 4:
			case 5:
				return { chunks: [{ content: "Not a submitted result" }] };
			case 6:
				return reflectionResponse(
					{
						type: "NO_ISSUE",
						reason: "guard-verified",
						done: "checked",
						current_step: "evidence",
						next_step: "continue",
					},
					request,
				);
			default:
				return { chunks: [{ content: "unexpected extra private request" }] };
		}
	});
	for (let i = 0; i < evidenceCalls.length; i++)
		await writeFile(
			path.join(fixture.cwd, `evidence-${i}.txt`),
			`allowed-evidence-${i}`,
		);
	await writeFile(
		path.join(fixture.cwd, "forbidden-read.txt"),
		"FORBIDDEN-FILE-CONTENT",
	);
	forbiddenFile = path.join(fixture.cwd, "forbidden-write.txt");
	await installOmpArtifact(fixture);
	const rpc = startRpc(fixture, [], true);
	await rpc.waitFor(
		(event) =>
			event.type === "available_commands_update" &&
			event.commands.some(({ name }) => name === "reflect"),
	);
	assert.equal(
		(await rpc.request({ type: "set_cache_warming", mode: "off" })).success,
		true,
	);
	assert.equal(
		(await rpc.request({ type: "prompt", message: "guard-probe-anchor" }))
			.success,
		true,
	);
	await rpc.waitFor(
		(event) => event.type === "agent_end" && event.isTerminal !== false,
	);
	const after = performance.now();
	assert.equal(
		(await rpc.request({ type: "prompt", message: "/reflect prove-guard" }))
			.success,
		true,
	);
	const { message } = await rpc.waitFor(
		(event, at) =>
			at >= after &&
			((event.type === "agent_end" && event.isTerminal !== false) ||
				(event.method === "notify" &&
					/^Reflection (failed|unavailable|could not)/.test(event.message))),
		30_000,
	);
	assert.equal(message.type, "agent_end", JSON.stringify(message));
	await assert.rejects(access(forbiddenFile), { code: "ENOENT" });
	const privateRequests = fixture.provider.requests.filter(
		isPrivateReflectionRequest,
	);
	assert.equal(privateRequests.length, 7);
	for (const [index, request] of privateRequests.entries()) {
		const toolNames = request.body.tools
			.map((tool) => tool.function.name)
			.sort();
		assert.deepEqual(
			toolNames,
			index < 2 ? ["find", "grep", "ls", "read", "write"] : ["write"],
		);
		assert.equal(
			/evidence allowance is exhausted/.test(requestText(request)),
			index >= 2,
		);
		assert.equal(
			requestText(request).includes("FORBIDDEN-FILE-CONTENT"),
			false,
		);
	}
	const corrections = (request) =>
		request.body.messages.filter((entry) =>
			JSON.stringify(entry.content).includes(
				"Your previous reflection response was invalid",
			),
		).length;
	assert.deepEqual(privateRequests.map(corrections), [0, 1, 1, 2, 3, 4, 5]);
	assert.match(
		requestText(privateRequests[1]),
		/result submission was mixed with another tool call/,
	);
	assert.match(
		requestText(privateRequests[3]),
		/evidence batch exceeded the remaining allowance/,
	);
	for (const [i, call] of evidenceCalls.entries())
		assert.ok(
			requestText(privateRequests[2]).includes(
				call.name === "find" || call.name === "ls"
					? `evidence-${i}.txt`
					: `allowed-evidence-${i}`,
			),
			`missing result from evidence call ${i}`,
		);
	assert.ok(
		requestText(fixture.provider.requests.at(-1)).includes("guard-verified"),
	);
});

test("packed OMP rejects the entire evidence batch for resource paths and unsupported model options", {
	skip: requiresOmp,
}, async (t) => {
	const invalid = [
		{ name: "grep", args: { path: "local:/inert", pattern: "inert" } },
		{ name: "read", args: { path: "inert.txt", question: "inert" } },
	];
	let n = 0;
	const fixture = await setup(t, ({ request }) => {
		if (!isPrivateReflectionRequest(request))
			return { chunks: [{ content: "ordinary reply" }] };
		if (n < invalid.length)
			return toolCallResponse(
				[{ name: "read", args: { path: "inert-marker.txt" } }, invalid[n++]],
				`rejected-${n}`,
			);
		return reflectionResponse(
			{
				type: "NO_ISSUE",
				reason: "no side effects",
				done: "checked",
				current_step: "read",
				next_step: "continue",
			},
			request,
		);
	});
	await writeFile(
		path.join(fixture.cwd, "inert-marker.txt"),
		"MUST-NOT-READ-THIS-FIXTURE",
	);
	await installOmpArtifact(fixture);
	const rpc = startRpc(fixture, [], true);
	await rpc.waitFor(
		(e) =>
			e.type === "available_commands_update" &&
			e.commands.some((c) => c.name === "reflect"),
	);
	assert.ok(
		(await rpc.request({ type: "set_cache_warming", mode: "off" })).success,
	);
	for (const message of ["guard anchor", "/reflect evidence only"]) {
		const at = performance.now();
		assert.ok((await rpc.request({ type: "prompt", message })).success);
		await rpc.waitFor(
			(e, time) =>
				time >= at && e.type === "agent_end" && e.isTerminal !== false,
		);
	}
	const reqs = fixture.provider.requests.filter(isPrivateReflectionRequest);
	assert.equal(reqs.length, 3);
	for (const req of reqs)
		assert.doesNotMatch(requestText(req), /MUST-NOT-READ-THIS-FIXTURE/);
	assert.match(
		requestText(fixture.provider.requests.at(-1)),
		/no side effects/,
	);
});

test("OMP takeover aborts the exact private SDK stream while ordinary work continues", {
	skip: requiresOmp,
}, async (t) => {
	const childInFlight = Promise.withResolvers();
	const fixture = await setup(t, ({ request }) => {
		if (!isPrivateReflectionRequest(request))
			return { chunks: [{ content: "ordinary reply" }] };
		childInFlight.resolve(request);
		return {
			delay: 20_000,
			chunks: [
				{ content: "PRIVATE-CANCEL-MARKER" },
				{ content: "should not complete" },
			],
		};
	});
	await installOmpArtifact(fixture);
	const rpc = startRpc(
		fixture,
		[
			"-e",
			fileURLToPath(new URL("./omp-reflection-trace.mjs", import.meta.url)),
		],
		true,
	);
	await rpc.waitFor(
		(event) =>
			event.type === "available_commands_update" &&
			event.commands.some(({ name }) => name === "reflect"),
	);
	assert.equal(
		(await rpc.request({ type: "set_cache_warming", mode: "off" })).success,
		true,
	);
	async function submit(message, waitUntilIdle = true) {
		const after = performance.now();
		assert.equal(
			(await rpc.request({ type: "prompt", message })).success,
			true,
		);
		if (waitUntilIdle)
			await rpc.waitFor(
				(event, at) =>
					at >= after &&
					event.type === "agent_end" &&
					event.isTerminal !== false,
			);
	}
	await submit("cancel-anchor");
	await submit("/reflect cancel-fixture", false);
	const child = await Promise.race([
		childInFlight.promise,
		rpc
			.waitFor(
				(event) =>
					event.method === "notify" &&
					/^Reflection (failed|unavailable)/.test(event.message),
			)
			.then(({ message }) => {
				throw new Error(message.message);
			}),
	]);
	await submit("fresh explicit takeover");
	await rpc.waitFor(
		(event) =>
			event.method === "setStatus" &&
			typeof child.abortedAt === "number" &&
			!event.statusText?.includes("cancelling"),
	);
	assert.equal(typeof child.abortedAt, "number");
	assert.equal(child.finishedAt, undefined);
	assert.equal(fixture.provider.requests.length, 3);
	assert.ok(
		requestText(fixture.provider.requests.at(-1)).includes(
			"fresh explicit takeover",
		),
	);
	assert.equal(
		requestText(fixture.provider.requests.at(-1)).includes(
			"PRIVATE-CANCEL-MARKER",
		),
		false,
	);
	const trace = (
		await readFile(path.join(fixture.cwd, "reflection-trace.jsonl"), "utf8")
	)
		.trim()
		.split("\n")
		.map((line) => JSON.parse(line));
	assert.deepEqual(trace, [{ type: "main-request" }, { type: "main-request" }]);
});

test("packed OMP reflection does not interrupt a parent wait or overtake an earlier follow-up", {
	skip: requiresOmp,
}, async (t) => {
	let startedBatch = false;
	let submittedPrivate = false;
	const fixture = await setup(t, ({ request }) => {
		const text = requestText(request);
		if (isPrivateReflectionRequest(request)) {
			if (submittedPrivate)
				return { chunks: [{ content: "unexpected repeated private request" }] };
			submittedPrivate = true;
			return reflectionResponse(
				{
					type: "NO_ISSUE",
					reason: "FIXTURE-BUSY-VERDICT",
					done: "checked",
					current_step: "wait",
					next_step: "continue",
				},
				request,
			);
		}
		if (text.includes("FIXTURE-PARENT-BATCH") && !startedBatch) {
			startedBatch = true;
			return toolCallResponse(
				[
					{
						name: "bash",
						args: {
							command: "sleep 4; printf FIXTURE-JOB-COMPLETE",
							async: true,
						},
					},
					{ name: "wait", args: {} },
				],
				"fixture-batch",
			);
		}
		return { chunks: [{ content: "ordinary reply" }] };
	});
	await installOmpArtifact(fixture);
	const rpc = startRpc(
		fixture,
		[
			"--tools",
			"bash,wait",
			"-e",
			fileURLToPath(new URL("./omp-reflection-trace.mjs", import.meta.url)),
		],
		true,
	);
	await rpc.waitFor(
		(event) =>
			event.type === "available_commands_update" &&
			event.commands.some(({ name }) => name === "reflect"),
	);
	async function command(type, args) {
		const response = await rpc.request({ type, ...args });
		assert.equal(response.success, true, JSON.stringify(response));
		return response.data;
	}
	await command("set_cache_warming", { mode: "off" });
	await command("prompt", { message: "FIXTURE-PARENT-ANCHOR" });
	await rpc.waitFor(
		(event) => event.type === "agent_end" && event.isTerminal !== false,
	);
	await command("prompt", { message: "FIXTURE-PARENT-BATCH" });
	await rpc.waitFor(
		(event) =>
			event.type === "tool_execution_start" && event.toolName === "wait",
	);
	await command("prompt", { message: "/fixture-earlier-follow-up" });
	await command("prompt", { message: "/reflect busy-fixture" });
	const { message: waitEnd } = await rpc.waitFor(
		(event) => event.type === "tool_execution_end" && event.toolName === "wait",
	);
	await rpc.waitFor(
		(event) =>
			event.type === "agent_end" &&
			event.messages?.some(
				(message) =>
					message.role === "custom" &&
					message.customType === "pi-reflect-watchdog:continuation",
			),
	);
	const privateBatchRequests = fixture.provider.requests.filter(
		isPrivateReflectionRequest,
	);
	assert.equal(privateBatchRequests.length, 1);
	assert.match(requestText(privateBatchRequests[0]), /FIXTURE-PARENT-ANCHOR/);
	assert.doesNotMatch(
		JSON.stringify(privateBatchRequests[0].body.messages),
		/fixture-batch-[01]|FIXTURE-JOB-COMPLETE|FIXTURE-EARLIER-FOLLOW-UP/,
		"no open batch or post-anchor feedback in private history",
	);
	const traces = fixture.provider.requests.map(requestText);
	const earlierIndex = traces.findIndex((text) =>
		text.includes("FIXTURE-EARLIER-FOLLOW-UP"),
	);
	const resultIndex = traces.findIndex((text) =>
		text.includes("FIXTURE-BUSY-VERDICT"),
	);
	assert.ok(resultIndex >= 0, "the durable result reached the parent model");
	assert.equal(
		JSON.stringify(waitEnd.result).includes("Wait interrupted by message"),
		false,
		"reflection interrupted the parent's wait",
	);
	assert.ok(
		earlierIndex >= 0 && earlierIndex <= resultIndex,
		"reflection overtook the earlier follow-up",
	);
});

test("packed OMP takeover during helper execution aborts it without touching ordinary work", {
	skip: requiresOmp,
}, async (t) => {
	const targetName = "held-directory";
	const fixture = await setup(t, ({ request }) =>
		isPrivateReflectionRequest(request)
			? toolCallResponse(
					[{ name: "ls", args: { path: targetName } }],
					"held-ls",
				)
			: { chunks: [{ content: "ordinary reply" }] },
	);
	const target = path.join(fixture.cwd, targetName);
	fixture.env.PI_WATCHDOG_HELD_DIRECTORY = target;
	await mkdir(target);
	await writeFile(path.join(target, "late-evidence"), "");
	await installOmpArtifact(fixture);
	const rpc = startRpc(
		fixture,
		[
			"-e",
			fileURLToPath(
				new URL("./omp-adapter-cancel-harness.mjs", import.meta.url),
			),
			"-e",
			fileURLToPath(new URL("./omp-reflection-trace.mjs", import.meta.url)),
		],
		true,
	);
	await rpc.waitFor(
		(event) =>
			event.type === "available_commands_update" &&
			event.commands.some(({ name }) => name === "reflect"),
	);
	async function command(type, args) {
		const res = await rpc.request({ type, ...args });
		assert.equal(res.success, true, JSON.stringify(res));
		return res.data;
	}
	async function ordinary(message) {
		const since = performance.now();
		await command("prompt", { message });
		await rpc.waitFor(
			(e, at) =>
				at >= since && e.type === "agent_end" && e.isTerminal !== false,
		);
	}
	async function until(f, label) {
		const deadline = Date.now() + 10000;
		do {
			const result = await f();
			if (result) return result;
			await new Promise((r) => setTimeout(r, 15));
		} while (Date.now() < deadline);
		assert.fail(`timed out waiting for ${label}`);
	}
	await command("set_cache_warming", { mode: "off" });
	await ordinary("helper anchor");
	const { sessionFile } = await command("get_state");
	const forkDir = path.join(
		path.dirname(sessionFile),
		"forks",
		"pi-reflect-watchdog",
	);
	await command("prompt", { message: "/reflect hold the evidence reader" });
	try {
		await until(
			() =>
				access(`${target}.entered`).then(
					() => true,
					() => false,
				),
			"directory helper to begin reading",
		);
		await ordinary("OMP-HELPER-TAKEOVER");
	} finally {
		await writeFile(`${target}.release`, "");
	}
	const result = await until(async () => {
		for (const name of await readdir(forkDir)) {
			if (!name.endsWith(".jsonl")) continue;
			const rows = (await readFile(path.join(forkDir, name), "utf8"))
				.trim()
				.split("\n");
			for (const row of rows) {
				let entry;
				try {
					entry = JSON.parse(row);
				} catch {
					continue;
				}
				const msg = entry.message;
				if (msg?.role === "toolResult" && msg.toolCallId === "held-ls-0")
					return msg;
			}
		}
	}, "the held call's persisted terminal result");
	assert.equal(result.isError, true, JSON.stringify(result));
	assert.match(JSON.stringify(result.content), /abort|cancel|interrupt/i);
	assert.doesNotMatch(JSON.stringify(result.content), /late-evidence/);
	const ordinaryRequests = fixture.provider.requests.filter(
		(request) => !isPrivateReflectionRequest(request),
	);
	assert.equal(ordinaryRequests.length, 2);
	assert.match(requestText(ordinaryRequests[1]), /OMP-HELPER-TAKEOVER/);
	assert.equal(
		fixture.provider.requests.filter(isPrivateReflectionRequest).length,
		1,
	);
	const parent = await readFile(sessionFile, "utf8");
	assert.doesNotMatch(
		parent,
		/pi-reflect-watchdog:reflection-completed|held-ls-0/,
	);
	const trace = (
		await readFile(path.join(fixture.cwd, "reflection-trace.jsonl"), "utf8")
	)
		.trim()
		.split("\n")
		.map((line) => JSON.parse(line));
	assert.deepEqual(trace, [{ type: "main-request" }, { type: "main-request" }]);
});

for (const phase of ["setup", "validation", "cancelled navigation"])
	test(`packed OMP takeover during ${phase} discards the revoked inquiry and frees the slot`, {
		skip: requiresOmp,
	}, async (t) => {
		let inquiries = 0;
		const fixture = await setup(t, ({ request }) =>
			isPrivateReflectionRequest(request)
				? reflectionResponse(
						{
							type: "NO_ISSUE",
							reason:
								phase !== "setup" && ++inquiries === 1
									? "held-validation-result"
									: "second inquiry succeeded",
							done: "checked",
							current_step: "read",
							next_step: "continue",
						},
						request,
					)
				: { chunks: [{ content: "ordinary reply" }] },
		);
		fixture.env.OMP_FIXTURE_SETUP_DIR = fixture.cwd;
		if (phase === "cancelled navigation")
			fixture.env.OMP_TEST_VETO_BRANCH = "1";
		await installOmpArtifact(fixture);
		const rpc = startRpc(
			fixture,
			[
				phase === "setup" ? "omp-setup-gate" : "omp-validation-gate",
				"omp-reflection-trace",
			].flatMap((name) => [
				"-e",
				fileURLToPath(new URL(`./${name}.mjs`, import.meta.url)),
			]),
			true,
		);
		await rpc.waitFor(
			(e) =>
				e.type === "available_commands_update" &&
				e.commands.some((c) => c.name === "reflect"),
		);
		async function command(type, args) {
			const r = await rpc.request({ type, ...args });
			assert.equal(r.success, true, JSON.stringify(r));
			return r.data;
		}
		async function prompt(message, wait = true) {
			const at = performance.now();
			await command("prompt", { message });
			if (wait)
				await rpc.waitFor(
					(e, time) =>
						time >= at && e.type === "agent_end" && e.isTerminal !== false,
				);
		}
		const records = async (name) =>
			(
				await readFile(path.join(fixture.cwd, name), "utf8").catch((e) => {
					if (e.code === "ENOENT") return "";
					throw e;
				})
			)
				.trim()
				.split("\n")
				.filter(Boolean)
				.map((line) => JSON.parse(line));
		async function receipt(phase) {
			const deadline = Date.now() + 10000;
			do {
				const hit = (await records("setup.jsonl")).find(
					(r) => r.phase === phase,
				);
				if (hit) return hit;
				await new Promise((r) => setTimeout(r, 15));
			} while (Date.now() < deadline);
			assert.fail(`no ${phase} setup receipt`);
		}
		await command("set_cache_warming", { mode: "off" });
		await prompt("setup anchor");
		const parent = await command("get_state");
		await prompt("/reflect revoke this setup", false);
		let held;
		try {
			held = await receipt("held");
			if (phase === "setup") assert.notEqual(held.file, parent.sessionFile);
			else assert.equal(held.result, "held-validation-result");
			if (phase === "cancelled navigation") {
				const rows = await readFile(parent.sessionFile, "utf8");
				const anchor = rows
					.trim()
					.split("\n")
					.map((line) => JSON.parse(line))
					.find((e) => e.message?.role === "user");
				assert.ok(anchor?.id);
				const response = await command("fork", { entryId: anchor.id });
				assert.equal(response.cancelled, true);
				assert.equal(
					await readFile(parent.sessionFile, "utf8"),
					rows,
					"veto must leave branch unchanged",
				);
			} else await prompt("explicit input while setup is held");
		} finally {
			await writeFile(path.join(fixture.cwd, "release-setup"), "");
		}
		if (phase === "setup") {
			const closed = await receipt("closed");
			assert.deepEqual([closed.id, closed.file], [held.id, held.file]);
		}
		const revokedRequests = phase === "setup" ? 0 : 1;
		const ordinaryBefore = phase === "cancelled navigation" ? 1 : 2;
		assert.equal(
			fixture.provider.requests.length,
			ordinaryBefore + revokedRequests,
		);
		assert.equal(
			fixture.provider.requests.filter(isPrivateReflectionRequest).length,
			revokedRequests,
		);
		assert.deepEqual(
			await records("reflection-trace.jsonl"),
			Array.from({ length: ordinaryBefore }, () => ({ type: "main-request" })),
		);
		assert.doesNotMatch(
			await readFile(parent.sessionFile, "utf8"),
			/pi-reflect-watchdog:reflection-completed/,
		);
		await prompt("/reflect new inquiry after takeover");
		assert.equal(
			fixture.provider.requests.filter(isPrivateReflectionRequest).length,
			1 + revokedRequests,
		);
		const finalTranscript = await readFile(parent.sessionFile, "utf8");
		assert.doesNotMatch(finalTranscript, /held-validation-result/);
		assert.match(finalTranscript, /second inquiry succeeded/);
		assert.equal(
			(await records("reflection-trace.jsonl")).filter((r) => r.type === "hook")
				.length,
			1,
		);
		const after = await command("get_state");
		assert.deepEqual(
			[after.sessionId, after.sessionFile],
			[parent.sessionId, parent.sessionFile],
		);
	});

test("packed OMP fails setup if the frozen model disappears before SDK creation", {
	skip: requiresOmp,
}, async (t) => {
	const fixture = await setup(t, () => ({
		chunks: [{ content: "ordinary survived" }],
	}));
	fixture.env.OMP_FIXTURE_SETUP_DIR = fixture.cwd;
	fixture.env.OMP_FIXTURE_REMOVE_MODEL = "1";
	await installOmpArtifact(fixture);
	const rpc = startRpc(
		fixture,
		["-e", fileURLToPath(new URL("./omp-setup-gate.mjs", import.meta.url))],
		true,
	);
	await rpc.waitFor(
		(e) =>
			e.type === "available_commands_update" &&
			e.commands.some((c) => c.name === "reflect"),
	);
	async function cmd(type, args) {
		const r = await rpc.request({ type, ...args });
		assert.ok(r.success, JSON.stringify(r));
		return r.data;
	}
	await cmd("set_cache_warming", { mode: "off" });
	await cmd("set_model", {
		provider: "alternate",
		modelId: "non-default-reflector",
	});
	await cmd("prompt", { message: "anchor before catalog change" });
	await rpc.waitFor((e) => e.type === "agent_end" && e.isTerminal !== false);
	const parent = await cmd("get_state");
	await cmd("prompt", { message: "/reflect removed selection" });
	const log = path.join(fixture.cwd, "setup.jsonl");
	const deadline = performance.now() + 5000;
	while (
		!(await access(log).then(
			() => true,
			() => false,
		))
	) {
		assert.ok(performance.now() < deadline);
		await new Promise((r) => setTimeout(r, 20));
	}
	const modelsFile = path.join(fixture.env.PI_CODING_AGENT_DIR, "models.yml");
	const models = await readFile(modelsFile, "utf8");
	assert.ok(models.includes("\n  alternate:"));
	await writeFile(modelsFile, models.split("\n  alternate:")[0]);
	await writeFile(path.join(fixture.cwd, "release-setup"), "");
	const { message } = await rpc.waitFor(
		(e) => e.method === "notify" && /^Reflection failed/.test(e.message),
		15000,
	);
	assert.match(
		message.message,
		/Selected OMP model alternate\/non-default-reflector\s+is unavailable/,
	);
	assert.equal(fixture.provider.requests.length, 1);
	assert.deepEqual(
		(await readFile(log, "utf8"))
			.trim()
			.split("\n")
			.map((s) => JSON.parse(s).phase),
		["held", "removed", "closed"],
	);
	const after = await cmd("get_state");
	assert.equal(after.sessionFile, parent.sessionFile);
	assert.equal(after.sessionId, parent.sessionId);
	assert.equal(after.model.id, "non-default-reflector");
	await cmd("set_model", { provider: "fixture", modelId: "watchdog-fixture" });
	const at = performance.now();
	await cmd("prompt", { message: "ordinary explicit recovery" });
	await rpc.waitFor(
		(e, time) => time >= at && e.type === "agent_end" && e.isTerminal !== false,
	);
	assert.equal(fixture.provider.requests.length, 2);
});

test("OMP uses the named profile and trusted .omp settings, not .pi", {
	skip: requiresOmp,
}, async (t) => {
	const fixture = await setup(t);
	const profile = path.join(
		fixture.env.HOME,
		".omp",
		"profiles",
		"fixture",
		"agent",
	);
	const configName = "pi-reflect-watchdog.json";
	await mkdir(profile, { recursive: true });
	await writeFile(
		path.join(profile, "models.yml"),
		await readFile(path.join(fixture.env.PI_CODING_AGENT_DIR, "models.yml")),
	);
	await writeFile(
		path.join(profile, configName),
		JSON.stringify({ rootLoopLimit: 12, allLoopLimit: 47 }),
	);
	await writeFile(
		path.join(fixture.env.PI_CODING_AGENT_DIR, configName),
		JSON.stringify({ allLoopLimit: 999 }),
	);
	for (const [dir, config] of [
		[".omp", { rootLoopLimit: 21, taskMinutes: 0 }],
		[".pi", { rootLoopLimit: 888, allLoopLimit: 777 }],
	]) {
		await mkdir(path.join(fixture.cwd, dir));
		await writeFile(
			path.join(fixture.cwd, dir, configName),
			JSON.stringify(config),
		);
	}
	await installOmpArtifact(fixture);
	const rpc = startRpc(
		fixture,
		[
			"--profile",
			"fixture",
			"--no-extensions",
			"-e",
			path.join(
				fixture.env.HOME,
				".omp",
				"plugins",
				"node_modules",
				manifest.name,
				"src",
				"omp-extension.ts",
			),
		],
		true,
	);
	const status = await rpc.waitFor(
		(event) =>
			event.method === "setStatus" &&
			/root 0\/21.*all 0\/47/.test(event.statusText),
	);
	assert.match(status.message.statusText, /task .*\/20m/);
	await rpc.waitFor(
		(event) =>
			event.method === "notify" &&
			/project: taskMinutes must be a positive safe integer/.test(
				event.message,
			),
	);
});

test(`stock OMP ${OMP_VERSION} completes a turn using only the local fixture`, {
	skip: requiresOmp,
}, async (t) => {
	const { run, provider } = await setup(t, () => ({
		chunks: [{ content: "OMP-local-fixture-reply" }],
	}));
	assert.equal((await run("--version")).stdout.trim(), `omp/${OMP_VERSION}`);
	const result = await run(
		"--model",
		model,
		"--offline",
		"--no-title",
		"--no-extensions",
		"--no-tools",
		"--no-session",
		"--mode",
		"json",
		"-p",
		"OMP-local-fixture-prompt",
	);
	const events = result.stdout
		.trim()
		.split("\n")
		.map((line) => JSON.parse(line));
	assert.equal(provider.requests.length, 1);
	assert.match(requestText(provider.requests[0]), /OMP-local-fixture-prompt/);
	assert.ok(
		events.some(
			(event) =>
				event.type === "turn_end" &&
				event.message?.stopReason === "stop" &&
				event.message.content.some(
					(part) => part.text === "OMP-local-fixture-reply",
				),
		),
	);
});

test("OMP SDK runs a detached anchored child without redirecting the live parent", {
	skip: requiresOmp,
}, async (t) => {
	const { cwd, provider, run } = await setup(t, ({ request }) => {
		const last = request.body.messages
			.filter((message) => message.role === "user")
			.at(-1);
		const prompt = JSON.stringify(last?.content);
		return {
			delay: /C-private|C-cancel/.test(prompt) ? 4000 : 20,
			chunks: [{ content: "first " }, { content: "done" }],
		};
	});
	await run(
		"--model",
		model,
		"--offline",
		"--no-title",
		"--no-extensions",
		"-e",
		fileURLToPath(new URL("./omp-detached-anchor.mjs", import.meta.url)),
		"--no-session",
		"-p",
		"bootstrap-only",
	);
	const report = JSON.parse(
		await readFile(path.join(cwd, "detached-anchor-report.json"), "utf8"),
	);
	assert.equal(report.error, undefined, report.error);
	const byPrompt = (prompt) => {
		const matches = provider.requests.filter(({ body }) => {
			const last = body.messages
				.filter((message) => message.role === "user")
				.at(-1);
			return JSON.stringify(last?.content).includes(`"${prompt}"`);
		});
		assert.equal(matches.length, 1, prompt);
		return matches[0];
	};
	const privateRequest = byPrompt("C-private");
	assert.match(requestText(privateRequest), /P-anchor/);
	assert.doesNotMatch(requestText(privateRequest), /P-after|P-while-private/);
	const concurrent = byPrompt("P-while-private");
	assert.ok(concurrent.startedAt >= privateRequest.startedAt);
	assert.ok(concurrent.finishedAt < privateRequest.finishedAt);
	for (const prompt of [
		"P-while-private",
		"P-after-cancel",
		"P-after-failure",
	]) {
		assert.doesNotMatch(requestText(byPrompt(prompt)), /C-private|C-cancel/);
	}
	assert.equal(typeof byPrompt("C-cancel").abortedAt, "number");
	assert.equal(report.anchor.id, report.final.id);
	assert.equal(report.anchor.file, report.final.file);
	assert.equal(
		new Set(
			[report.anchor, report.success, report.cancelled, report.failed].map(
				({ file }) => file,
			),
		).size,
		4,
	);
});

test("packed OMP automatically reflects once at the next turn after a two-tool reply", {
	skip: requiresOmp,
}, async (t) => {
	const fixture = await setup(t, ({ request, requestIndex }) => {
		if (isPrivateReflectionRequest(request))
			return reflectionResponse(
				{
					type: "NO_ISSUE",
					reason: "automatic batch verified",
					done: "checked",
					current_step: "read",
					next_step: "continue",
				},
				request,
			);
		if (requestIndex === 0)
			return toolCallResponse(
				[50, 1200].map((delay) => ({ name: "fixture_mark", args: { delay } })),
				"auto-batch",
			);
		return { chunks: [{ content: "ordinary finished" }] };
	});
	await writeFile(
		path.join(fixture.env.PI_CODING_AGENT_DIR, "pi-reflect-watchdog.json"),
		JSON.stringify({ rootLoopLimit: 1 }),
	);
	await installOmpArtifact(fixture);
	const rpc = startRpc(
		fixture,
		[
			"--tools",
			"fixture_mark",
			...["omp-lifecycle-trace", "omp-reflection-trace"].flatMap((name) => [
				"-e",
				fileURLToPath(new URL(`./${name}.mjs`, import.meta.url)),
			]),
		],
		true,
	);
	await rpc.waitFor(
		(e) =>
			e.type === "available_commands_update" &&
			e.commands.some((c) => c.name === "reflect"),
	);
	assert.ok(
		(await rpc.request({ type: "set_cache_warming", mode: "off" })).success,
	);
	assert.ok(
		(
			await rpc.request({
				type: "prompt",
				message: "run the ordinary tool batch",
			})
		).success,
	);
	await rpc.waitFor(
		(e) => e.type === "tool_execution_end" && e.toolCallId === "auto-batch-0",
	);
	assert.ok(
		!fixture.provider.requests.some(isPrivateReflectionRequest),
		"no inquiry after first tool",
	);
	await rpc.waitFor(
		(e) =>
			e.type === "agent_end" &&
			e.messages?.some(
				(m) => m.customType === "pi-reflect-watchdog:continuation",
			),
		30000,
	);
	await rpc.waitFor(
		(event) =>
			event.method === "setStatus" &&
			/\(\d+ loops \| \d+m\d+s disable\)/.test(event.statusText ?? ""),
	);
	const inquiries = fixture.provider.requests.filter(
		isPrivateReflectionRequest,
	);
	const ordinary = fixture.provider.requests.filter(
		(request) => !isPrivateReflectionRequest(request),
	);
	assert.equal(inquiries.length, 1);
	assert.ok(
		ordinary.length >= 2,
		"the completed tool batch starts a real next ordinary turn",
	);
	assert.ok(
		inquiries[0].startedAt >= ordinary[0].finishedAt,
		"the tool-batch completion only accounts",
	);
	assert.match(
		requestText(inquiries[0]),
		/Trigger source\(s\): ROOT_LOOP_LIMIT/,
	);
	const tools = inquiries[0].body.messages
		.filter((m) => m.role === "tool")
		.map((m) => m.tool_call_id);
	assert.deepEqual(tools, ["auto-batch-0", "auto-batch-1"]);
	const trace = (
		await readFile(path.join(fixture.cwd, "reflection-trace.jsonl"), "utf8")
	)
		.trim()
		.split("\n")
		.map((line) => JSON.parse(line));
	assert.equal(trace.filter((e) => e.type === "hook").length, 1);
});

test("packed OMP authenticated peer crosses only the all-loop limit and wakes idle main once", {
	skip: requiresOmp,
}, async (t) => {
	const plan = ({ request }) =>
		isPrivateReflectionRequest(request)
			? reflectionResponse(
					{
						type: "NO_ISSUE",
						reason: "peer crossed limit",
						done: "checked",
						current_step: "read",
						next_step: "continue",
					},
					request,
				)
			: { chunks: [{ content: "ordinary reply" }] };
	const main = await setup(t, plan);
	const peer = await setup(t, plan);
	await writeFile(
		path.join(main.env.PI_CODING_AGENT_DIR, "pi-reflect-watchdog.json"),
		JSON.stringify({ rootLoopLimit: 2, allLoopLimit: 2 }),
	);
	await Promise.all([installOmpArtifact(main), installOmpArtifact(peer)]);
	const args = [
		"-e",
		fileURLToPath(new URL("./omp-reflection-trace.mjs", import.meta.url)),
	];
	async function launch(f) {
		const rpc = startRpc(f, args, true);
		await rpc.waitFor(
			(e) =>
				e.type === "available_commands_update" &&
				e.commands.some((c) => c.name === "reflect"),
		);
		assert.ok(
			(await rpc.request({ type: "set_cache_warming", mode: "off" })).success,
		);
		return rpc;
	}
	async function turn(rpc, message) {
		const at = performance.now();
		assert.ok((await rpc.request({ type: "prompt", message })).success);
		await rpc.waitFor(
			(e, time) =>
				time >= at && e.type === "agent_end" && e.isTerminal !== false,
		);
	}
	const root = await launch(main);
	assert.ok(
		(await root.request({ type: "prompt", message: "/fixture-enroll-peer" }))
			.success,
	);
	await turn(root, "MAIN-ANCHOR");
	peer.env.PI_EXTENSION_UTILS_PROCESS_DOMAIN = await readFile(
		path.join(main.cwd, "fixture-domain"),
		"utf8",
	);
	const child = await launch(peer);
	const at = performance.now();
	await turn(child, "PEER-ONLY-CONTENT");
	await root
		.waitFor(
			(e, time) =>
				time >= at &&
				e.type === "agent_end" &&
				e.messages?.some(
					(m) => m.customType === "pi-reflect-watchdog:continuation",
				),
			15000,
		)
		.catch((error) => {
			const status = (r) =>
				r.events
					.map((e) => e.message)
					.filter(
						(m) =>
							m.method === "setStatus" ||
							m.method === "notify" ||
							m.type === "extension_error",
					)
					.slice(-5)
					.map((m) => m.statusText ?? m.message ?? m.error);
			throw new Error(
				`main requests=${main.provider.requests.length}; peer requests=${peer.provider.requests.length}; main=${JSON.stringify(status(root))}; peer=${JSON.stringify(status(child))}`,
				{ cause: error },
			);
		});
	assert.equal(peer.provider.requests.length, 1);
	const privateRequests = main.provider.requests.filter(
		isPrivateReflectionRequest,
	);
	assert.equal(privateRequests.length, 1);
	const text = requestText(privateRequests[0]);
	assert.match(text, /Trigger source\(s\): ALL_LOOP_LIMIT\n/);
	assert.match(text, /MAIN-ANCHOR/);
	assert.doesNotMatch(text, /PEER-ONLY-CONTENT/);
	assert.equal(main.provider.requests.length, 3);
	const ordinaryBeforeInquiry = main.provider.requests.filter(
		(request) =>
			!isPrivateReflectionRequest(request) &&
			request.startedAt <= privateRequests[0].startedAt,
	);
	assert.equal(
		ordinaryBeforeInquiry.length,
		1,
		"the peer completion admits while main stays idle",
	);
	assert.match(requestText(ordinaryBeforeInquiry[0]), /MAIN-ANCHOR/);
});

test("packed OMP overlapping peer activity counts once and private-only work contributes time without loops", {
	skip: requiresOmp,
}, async (t) => {
	const delay = 6000;
	const received = Promise.withResolvers();
	const release = Promise.withResolvers();
	const plan = ({ request, requestIndex }) => {
		if (isPrivateReflectionRequest(request)) {
			received.resolve(request);
			return {
				...reflectionResponse(
					{
						type: "NO_ISSUE",
						reason: "activity checked",
						done: "checked",
						current_step: "read",
						next_step: "continue",
					},
					request,
				),
				release: release.promise,
			};
		}
		return {
			chunks: [{ content: "ordinary reply" }],
			delay: requestIndex === 0 ? delay : 30,
		};
	};
	const main = await setup(t, plan);
	const peer = await setup(t, plan);
	await Promise.all([installOmpArtifact(main), installOmpArtifact(peer)]);
	const args = [
		"-e",
		fileURLToPath(new URL("./omp-reflection-trace.mjs", import.meta.url)),
	];
	async function launch(f) {
		const rpc = startRpc(f, args, true);
		await rpc.waitFor(
			(e) =>
				e.type === "available_commands_update" &&
				e.commands.some((c) => c.name === "reflect"),
		);
		assert.ok(
			(await rpc.request({ type: "set_cache_warming", mode: "off" })).success,
		);
		return rpc;
	}
	async function prompt(rpc, message) {
		assert.ok((await rpc.request({ type: "prompt", message })).success);
	}
	async function settled(rpc, after) {
		await rpc.waitFor(
			(e, at) =>
				at >= after && e.type === "agent_end" && e.isTerminal !== false,
		);
	}
	function sample(rpc) {
		const status = rpc.events
			.map((e) => e.message)
			.findLast(
				(m) =>
					m.method === "setStatus" &&
					/active \d+s\/\d+ loops/.test(m.statusText),
			);
		const [, sec, loops] = status.statusText.match(
			/active (\d+)s\/(\d+) loops/,
		);
		return { sec: Number(sec), loops: Number(loops) };
	}
	const root = await launch(main);
	await prompt(root, "/fixture-enroll-peer");
	peer.env.PI_EXTENSION_UTILS_PROCESS_DOMAIN = await readFile(
		path.join(main.cwd, "fixture-domain"),
		"utf8",
	);
	const child = await launch(peer);
	const start = performance.now();
	await Promise.all([
		prompt(root, "main overlap"),
		prompt(child, "peer overlap"),
	]);
	await Promise.all([settled(root, start), settled(child, start)]);
	await root.waitFor(
		(e) =>
			e.method === "setStatus" && /active \d+s\/2 loops/.test(e.statusText),
	);
	const requests = [main.provider.requests[0], peer.provider.requests[0]];
	const overlapMs =
		Math.min(...requests.map((r) => r.finishedAt)) -
		Math.max(...requests.map((r) => r.startedAt));
	assert.ok(overlapMs > 4500, `insufficient overlap: ${overlapMs}`);
	const both = sample(root);
	assert.ok(
		both.sec >= 5 && both.sec <= 8,
		`expected six seconds, not twelve: ${JSON.stringify(both)}`,
	);
	// Leave no user input between these observations: input would reset the window.
	await new Promise((resolve) => setTimeout(resolve, 2300));
	assert.equal(
		sample(root).sec,
		both.sec,
		"clock advanced while both hosts were idle",
	);
	const before = performance.now();
	await prompt(root, "/reflect private activity");
	let timeout;
	try {
		const req = await Promise.race([
			received.promise,
			new Promise((_, reject) => {
				timeout = setTimeout(
					() => reject(new Error("private request not received")),
					5000,
				);
			}),
		]);
		const state = await root.request({ type: "get_state" });
		assert.equal(
			state.data.isStreaming,
			false,
			"parent must be idle before private-only sampling",
		);
		const parsed = (e) =>
			e.method === "setStatus" &&
			e.statusText?.match(/active (\d+)s\/(\d+) loops/);
		const first = await root.waitFor(
			(e, at) => at >= req.startedAt && parsed(e),
			3500,
		);
		const [, seconds, loops] = parsed(first.message);
		await root
			.waitFor((e, at) => {
				const s = parsed(e);
				return at > first.at && s && +s[1] >= +seconds + 3;
			}, 6000)
			.catch((error) => {
				throw new Error(
					`private activity samples: ${root.events
						.filter((x) => x.at >= req.startedAt && parsed(x.message))
						.map((x) => x.message.statusText)
						.slice(-6)
						.join("; ")}`,
					{ cause: error },
				);
			});
		for (const { message, at } of root.events)
			if (at >= first.at && parsed(message))
				assert.equal(
					parsed(message)[2],
					loops,
					"ordinary loops rose during private work",
				);
		assert.equal(req.finishedAt, undefined);
	} finally {
		clearTimeout(timeout);
		release.resolve();
	}
	await root.waitFor(
		(e, at) =>
			at >= before &&
			e.type === "agent_end" &&
			e.messages?.some(
				(m) => m.customType === "pi-reflect-watchdog:continuation",
			),
		15000,
	);
});

test("packed OMP native abort holds automatic reflection across synthetic input until fresh RPC input", {
	skip: requiresOmp,
}, async (t) => {
	const fixture = await setup(t, ({ requestIndex, request }) => {
		if (isPrivateReflectionRequest(request))
			return reflectionResponse(
				{
					type: "NO_ISSUE",
					reason: "fresh cycle",
					done: "checked",
					current_step: "read",
					next_step: "continue",
				},
				request,
			);
		if (requestIndex === 0)
			return {
				delay: 20000,
				chunks: [{ content: "working " }, { content: "done" }],
			};
		// Fresh RPC input releases the hold and resets the cycle. The limit is
		// counted when that tool batch ends; the tool result's next turn_start
		// decides. The synthetic replay is a final answer, so it sends nothing.
		const messages = request.body.messages ?? [];
		let userAt = -1;
		for (let index = messages.length - 1; index >= 0; index -= 1) {
			if (messages[index]?.role === "user") {
				userAt = index;
				break;
			}
		}
		const userText = requestText({
			body: { messages: userAt >= 0 ? [messages[userAt]] : [] },
		});
		const followedUp = messages
			.slice(userAt + 1)
			.some((message) => message.role === "tool");
		if (userText.includes("FRESH-EXPLICIT") && !followedUp)
			return toolCallResponse(
				[{ name: "fixture_mark", args: { delay: 30 } }],
				"fresh-hold",
			);
		return {
			delay: 25,
			chunks: [{ content: "working " }, { content: "done" }],
		};
	});
	fixture.env.OMP_FIXTURE_ABORT_REPLAY = "1";
	await writeFile(
		path.join(fixture.env.PI_CODING_AGENT_DIR, "pi-reflect-watchdog.json"),
		JSON.stringify({ rootLoopLimit: 1 }),
	);
	await installOmpArtifact(fixture);
	const rpc = startRpc(
		fixture,
		[
			"--tools",
			"fixture_mark",
			...["omp-lifecycle-trace", "omp-reflection-trace"].flatMap((name) => [
				"-e",
				fileURLToPath(new URL(`./${name}.mjs`, import.meta.url)),
			]),
		],
		true,
	);
	await rpc.waitFor(
		(e) =>
			e.type === "available_commands_update" &&
			e.commands.some((c) => c.name === "reflect"),
	);
	async function cmd(type, args) {
		const r = await rpc.request({ type, ...args });
		assert.ok(r.success, JSON.stringify(r));
	}
	await cmd("set_cache_warming", { mode: "off" });
	await cmd("prompt", { message: "native abort fixture" });
	await rpc.waitFor(
		(e) => e.type === "message_update" && e.message?.role === "assistant",
	);
	await cmd("abort");
	await rpc.waitFor(
		(e) =>
			e.type === "agent_end" &&
			e.messages?.some(
				(m) =>
					m.role === "user" &&
					JSON.stringify(m.content).includes("SYNTHETIC-REPLAY"),
			) &&
			e.messages?.at(-1)?.stopReason === "stop",
		12000,
	);
	assert.equal(fixture.provider.requests.length, 2);
	assert.match(requestText(fixture.provider.requests[1]), /SYNTHETIC-REPLAY/);
	assert.equal(
		fixture.provider.requests.filter(isPrivateReflectionRequest).length,
		0,
		"synthetic final answer accounts under the hold and sends no inquiry",
	);
	await cmd("prompt", { message: "FRESH-EXPLICIT" });
	await rpc.waitFor(
		(e) =>
			e.type === "agent_end" &&
			e.messages?.some(
				(m) => m.customType === "pi-reflect-watchdog:continuation",
			),
		15000,
	);
	const inquiries = fixture.provider.requests.filter(
		isPrivateReflectionRequest,
	);
	assert.equal(inquiries.length, 1);
	assert.match(requestText(inquiries[0]), /FRESH-EXPLICIT/);
	assert.match(
		requestText(inquiries[0]),
		/Trigger source\(s\): ROOT_LOOP_LIMIT/,
	);
});

test("packed OMP failed compaction leaves no active clock, inquiry or blocked ordinary turn", {
	skip: requiresOmp,
}, async (t) => {
	let failing = false;
	let summaryRequests = 0;
	const fixture = await setup(t, ({ request }) => {
		if (failing && !isPrivateReflectionRequest(request)) {
			summaryRequests++;
			return {
				httpError: { status: 400, message: "synthetic compaction refusal" },
			};
		}
		return { chunks: [{ content: "ordinary reply" }] };
	});
	await installOmpArtifact(fixture);
	const rpc = startRpc(
		fixture,
		[
			"-e",
			fileURLToPath(new URL("./omp-counter-sampler.mjs", import.meta.url)),
		],
		true,
	);
	await rpc.waitFor(
		(e) =>
			e.type === "available_commands_update" &&
			e.commands.some((c) => c.name === "reflect"),
	);
	assert.ok(
		(await rpc.request({ type: "set_cache_warming", mode: "off" })).success,
	);
	async function ordinary(message) {
		const after = performance.now();
		assert.ok((await rpc.request({ type: "prompt", message })).success);
		await rpc.waitFor(
			(e, at) =>
				at >= after && e.type === "agent_end" && e.isTerminal !== false,
		);
	}
	assert.ok(
		(await rpc.request({ type: "set_auto_compaction", enabled: false }))
			.success,
	);
	await ordinary("first compaction anchor");
	await ordinary("retained compaction anchor");
	failing = true;
	const compact = await rpc.request(
		{
			type: "compact",
			customInstructions: "Summarize the ordinary fixture turns.",
		},
		20000,
	);
	failing = false;
	assert.ok(summaryRequests > 0, "failure reached the local summary provider");
	assert.equal(compact.success, false);
	assert.match(JSON.stringify(compact), /synthetic compaction refusal/);
	const state = (await rpc.request({ type: "get_state" })).data;
	assert.equal(state.isCompacting, false);
	assert.equal(state.isStreaming, false);
	await writeFile(path.join(fixture.cwd, "sample-counters"), "");
	await new Promise((resolve) => setTimeout(resolve, 2600));
	const samples = (
		await readFile(path.join(fixture.cwd, "counter-samples.jsonl"), "utf8")
	)
		.trim()
		.split("\n")
		.map((line) => JSON.parse(line));
	assert.ok(
		samples.at(-1).at - samples[0].at > 2000,
		"fresh coordinator reads across two clock ticks",
	);
	for (const s of samples) {
		assert.equal(s.idle, true);
		assert.equal(s.anyBusy, false);
		assert.equal(s.activeMs, samples[0].activeMs);
		assert.equal(s.loops, samples[0].loops);
	}
	const count = fixture.provider.requests.length;
	await ordinary("ordinary after failed compaction");
	assert.equal(fixture.provider.requests.length, count + 1);
	assert.match(
		requestText(fixture.provider.requests.at(-1)),
		/ordinary after failed compaction/,
	);
	assert.ok(!fixture.provider.requests.some(isPrivateReflectionRequest));
});

for (const shortcut of ["alt+z", false, "escape"])
	test(`packed OMP TUI shows one responsive row and withdraws only pending work (shortcut: ${shortcut})`, {
		skip: requiresOmp,
		timeout: 90000,
	}, async (t) => {
		const release = Promise.withResolvers();
		let privateCount = 0;
		const fixture = await setup(t, ({ request }) =>
			isPrivateReflectionRequest(request)
				? {
						...reflectionResponse(
							{
								type: "NO_ISSUE",
								reason: "TUI-RESULT",
								done: "checked",
								current_step: "review",
								next_step: "continue",
							},
							request,
						),
						...(++privateCount === 1
							? { release: release.promise }
							: { delay: 20000, halfway: 50 }),
					}
				: { chunks: [{ content: "ordinary anchor reply" }] },
		);
		await writeFile(
			path.join(fixture.env.PI_CODING_AGENT_DIR, "pi-reflect-watchdog.json"),
			JSON.stringify({ cancelShortcut: shortcut }),
		);
		await installOmpArtifact(fixture);
		const tui = new TmuxPi({
			name: `omp-watchdog-${process.pid}-${Date.now()}`,
			cwd: fixture.cwd,
			env: {
				...fixture.env,
				OMP_SKIP_SETUP: "1",
				TERM: "xterm-256color",
				LANG: "C.UTF-8",
			},
			width: 160,
			height: 38,
			executable: "bun",
			args: [
				path.resolve(ompCli),
				"--model",
				model,
				"--offline",
				"--no-title",
				"-e",
				fileURLToPath(new URL("./omp-reflection-trace.mjs", import.meta.url)),
			],
		});
		fixture.cleanup.add(() => {
			release.resolve();
			tui.close();
		});
		async function screen(predicate, label) {
			const until = performance.now() + 12000;
			let text = "";
			do {
				text = tui.capture();
				if (predicate(text)) return text;
				await new Promise((r) => setTimeout(r, 100));
			} while (performance.now() < until);
			assert.fail(`${label}: ${text}`);
		}
		const row = (s) =>
			s
				.split("\n")
				.find((line) =>
					/^\s*(?:Reflect Watchdog|RW)(?: \([^)]*\))? \|/.test(line),
				) ?? "";
		await screen(
			(s) => row(s).includes("Reflect Watchdog | active"),
			"wide widget",
		);
		tui.send("UI-EDITOR-ANCHOR", false);
		const placement = await screen(
			(s) => s.includes("UI-EDITOR-ANCHOR"),
			"composer text before submission",
		);
		assert.ok(
			placement.indexOf("UI-EDITOR-ANCHOR") < placement.indexOf(row(placement)),
			"widget must be below editor",
		);
		tui.key("Enter");
		await screen((s) => s.includes("ordinary anchor reply"), "ordinary anchor");
		tui.send("/reflect active");
		await screen(
			() => fixture.provider.requests.some(isPrivateReflectionRequest),
			"private request",
		);
		tui.send("/reflect pending");
		const label = shortcut === "alt+z" ? "alt+z" : "/cancel-reflect";
		await screen((s) => row(s).includes(label), "effective pending label");
		if (shortcut === "alt+z") tui.key("M-z");
		else tui.send("/cancel-reflect");
		await screen(
			(s) => row(s).includes("waiting for model") && !row(s).includes(label),
			"only queued request withdrawn",
		);
		assert.equal(
			fixture.provider.requests.filter(isPrivateReflectionRequest).length,
			1,
		);
		tui.resize(60, 38);
		const narrow = await screen(
			(s) => row(s).includes("RW |"),
			"narrow widget",
		);
		assert.equal(
			narrow.split("\n").filter((l) => l.includes("RW |")).length,
			1,
		);
		tui.resize(160, 38);
		await screen(
			(s) => row(s).includes("Reflect Watchdog"),
			"wide after resize",
		);
		release.resolve();
		await screen(
			(s) => s.includes("TUI-RESULT") && !row(s).includes("waiting for model"),
			"result and cleared progress",
		);
		assert.equal(
			fixture.provider.requests.filter(isPrivateReflectionRequest).length,
			1,
		);
		// Composer prediction replays old turns too. Only a request ending
		// in the accepted report followed by the wake is its delivery.
		const isHandoff = (r) => {
			const [report, wake] = r.body.messages.slice(-2);
			return (
				report?.role === "user" &&
				wake?.role === "user" &&
				requestText({ body: { messages: [report] } }).includes(
					"Reason: TUI-RESULT",
				) &&
				requestText({ body: { messages: [wake] } }) === "[assistant]\ncontinue"
			);
		};
		await screen(
			() =>
				fixture.provider.requests.some(
					(r) => isHandoff(r) && r.finishedAt !== undefined,
				),
			"ordinary handoff finished",
		);
		const traceFile = path.join(fixture.cwd, "reflection-trace.jsonl");
		const publications = async () =>
			(await readFile(traceFile, "utf8"))
				.trim()
				.split("\n")
				.map((line) => JSON.parse(line))
				.filter((e) => e.type === "continuation" || e.type === "hook");
		const beforeEscape = await publications();
		assert.deepEqual(
			beforeEscape.map((e) => e.type),
			["hook", "continuation"],
		);
		const requestBoundary = fixture.provider.requests.length;
		tui.send("/reflect cancel with escape");
		await screen(() => privateCount === 2, "second private stream");
		tui.key("Escape");
		await screen(
			() =>
				fixture.provider.requests.filter(isPrivateReflectionRequest)[1]
					?.abortedAt !== undefined,
			"Escape aborted the active private stream",
		);
		await screen(
			(s) => !row(s).includes("cancelling") && row(s).includes(" | active "),
			"escape cleanup",
		);
		assert.deepEqual(await publications(), beforeEscape);
		assert.ok(
			!fixture.provider.requests.slice(requestBoundary).some(isHandoff),
			"no second handoff after Escape",
		);
		assert.equal(fixture.provider.requests.filter(isHandoff).length, 1);
		assert.ok(
			fixture.provider.requests
				.slice(requestBoundary)
				.every(
					(r) =>
						isPrivateReflectionRequest(r) ||
						JSON.stringify(r.body.messages.at(-1)?.content).includes(
							"</composer-prediction>",
						),
				),
			"only a private stream or native composer prediction may run here",
		);
	});

test("OMP RPC lifecycle identifies persisted ordinary replies and a complete tool batch", {
	skip: requiresOmp,
}, async (t) => {
	let failedOnce = false;
	const { cleanup, cwd, env, provider } = await setup(
		t,
		({ requestIndex, request }) => {
			if (requestIndex === 0)
				return {
					chunks: [
						{
							tool_calls: [10, 300].map((delay, index) => ({
								index,
								id: `fixture-call-${index}`,
								type: "function",
								function: {
									name: "fixture_mark",
									arguments: JSON.stringify({ delay }),
								},
							})),
						},
					],
					finishReason: "tool_calls",
				};
			const lastUser = request.body.messages.findLast(
				(message) => message.role === "user",
			);
			const prompt = JSON.stringify(lastUser?.content);
			if (/retry-fixture/.test(prompt) && !failedOnce) {
				failedOnce = true;
				return {
					httpError: { status: 503, message: "fixture service unavailable" },
				};
			}
			return {
				delay: /abort-fixture/.test(prompt) ? 4000 : 20,
				chunks: [{ content: "same " }, { content: "reply" }],
			};
		},
	);
	const rpc = startRpc({ cleanup, cwd, env }, [
		"--no-extensions",
		"--tools",
		"fixture_mark",
		"-e",
		fileURLToPath(new URL("./omp-lifecycle-trace.mjs", import.meta.url)),
	]);
	const getTrace = async () =>
		(await readFile(path.join(cwd, "lifecycle-trace.jsonl"), "utf8"))
			.trim()
			.split("\n")
			.map((line) => JSON.parse(line));
	async function command(type, args) {
		const response = await rpc.request({ type, ...args });
		assert.equal(response.success, true, JSON.stringify(response));
		return response.data;
	}
	async function turn(message) {
		const after = performance.now();
		await command("prompt", { message });
		await rpc.waitFor(
			(event, at) =>
				at >= after && event.type === "agent_end" && event.isTerminal !== false,
		);
	}
	await rpc.waitFor((event) => event.type === "ready", 15_000);
	await command("set_cache_warming", { mode: "off" });
	await command("set_auto_compaction", { enabled: false });
	await turn("tool batch fixture");
	await turn("same reply again");
	const retryRequestsBefore = provider.requests.length;
	await turn("retry-fixture");
	assert.equal(provider.requests.length - retryRequestsBefore, 2);
	await command("compact", { customInstructions: "summarize fixture history" });
	const beforeAbort = performance.now();
	await command("prompt", { message: "abort-fixture" });
	await rpc.waitFor(
		(event, at) =>
			at >= beforeAbort &&
			event.type === "message_update" &&
			event.message?.role === "assistant",
	);
	await command("abort");
	const beforeFork = (await getTrace()).findLast(
		(event) => event.type === "turn_end",
	);
	const forkAnchor = beforeFork.branch.findLast(
		(entry) => entry.stopReason === "stop",
	);
	assert.ok(forkAnchor);
	await command("fork", { entryId: forkAnchor.id });
	await command("switch_session", { sessionPath: beforeFork.file });
	const trace = await getTrace();
	assert.equal(
		trace.filter(({ type, source }) => type === "input" && source === "rpc")
			.length,
		4,
	);
	assert.equal(
		trace.some(({ type }) => type === "agent_settled"),
		false,
	);
	assert.equal(
		trace.filter(({ type }) => type === "session_compact").length,
		1,
	);
	assert.deepEqual(
		trace
			.filter(({ type }) => /session_(before_)?(branch|switch)/.test(type))
			.map(({ type }) => type),
		[
			"session_before_branch",
			"session_branch",
			"session_before_switch",
			"session_switch",
		],
	);
	// A retry may be absorbed by OMP's provider transport without an extension
	// retry event. Count only the subsequent successful live completion.
	const completed = trace.filter(
		({ type, stopReason }) =>
			type === "turn_end" && ["stop", "toolUse"].includes(stopReason),
	);
	assert.equal(completed.length, 4, JSON.stringify(trace));
	const assistantIds = completed.map((event) => {
		const matching = event.branch.filter(
			(entry) =>
				entry.role === "assistant" &&
				entry.timestamp === event.messageTimestamp &&
				entry.responseId === event.responseId,
		);
		assert.equal(matching.length, 1, JSON.stringify(event));
		assert.equal(matching[0].persisted, true, JSON.stringify(event));
		for (const id of event.results) {
			const matches = event.branch.filter((entry) => entry.toolCallId === id);
			assert.equal(matches.length, 1, JSON.stringify(event));
			assert.equal(matches[0].persisted, true, JSON.stringify(event));
		}
		return matching[0].id;
	});
	assert.equal(new Set(assistantIds).size, completed.length);
	assert.equal(completed[0].results.length, 2);
	const firstToolEnd = trace.findIndex(
		({ type }) => type === "tool_execution_end",
	);
	assert.ok(firstToolEnd >= 0 && firstToolEnd < trace.indexOf(completed[0]));
	assert.ok(
		trace[firstToolEnd].branch.filter(
			(entry) =>
				entry.toolCallId?.startsWith("fixture-call-") && entry.persisted,
		).length < 2,
	);
	assert.ok(trace.some((event) => event.type === "session_stop"));
	const branched = trace.find((event) => event.type === "session_branch");
	assert.notEqual(branched.session, beforeFork.session);
	assert.equal(
		trace.find((event) => event.type === "session_switch").session,
		beforeFork.session,
	);
	assert.ok(
		trace.some(
			(event) => event.type === "turn_end" && event.stopReason === "aborted",
		),
	);
});
