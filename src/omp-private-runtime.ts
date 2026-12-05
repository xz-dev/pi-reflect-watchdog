import { constants } from "node:fs";
import { glob, lstat, mkdir, open, opendir } from "node:fs/promises";
import path from "node:path";
import {
	createAgentSession,
	type ExtensionAPI,
	type ExtensionContext,
	SessionManager,
	Settings,
	z,
} from "@oh-my-pi/pi-coding-agent";
import { grep } from "@oh-my-pi/pi-natives";
import type {
	PrivateChildSession,
	PrivateRuntime,
} from "pi-extension-utils/private-inquiry";

const EVIDENCE = new Set(["read", "ls", "grep", "find"]);
const INLINE = "<inline-0>";

type ForkInput = Parameters<PrivateRuntime["fork"]>[0];
type OmpSession = Awaited<ReturnType<typeof createAgentSession>>["session"];

async function writeResult(file: string, text: string, signal?: AbortSignal) {
	const before = await lstat(file, { bigint: true });
	if (!before.isFile()) throw new Error("The result must be a regular file.");
	const handle = await open(
		file,
		constants.O_WRONLY |
			(constants.O_NOFOLLOW ?? 0) |
			(constants.O_NONBLOCK ?? 0),
	);
	try {
		const after = await handle.stat({ bigint: true });
		if (
			!after.isFile() ||
			after.ino === 0n ||
			after.dev !== before.dev ||
			after.ino !== before.ino
		)
			throw new Error("The result file was replaced.");
		signal?.throwIfAborted();
		await handle.truncate(0);
		await handle.writeFile(text, { encoding: "utf8", signal });
	} finally {
		await handle.close();
	}
}

/** Capture host state synchronously; each shared attempt materializes its own child. */
export function captureOmpPrivateFork(
	ctx: ExtensionContext,
	thinking: ReturnType<ExtensionAPI["getThinkingLevel"]>,
): PrivateRuntime["fork"] {
	const parentId = ctx.sessionManager.getSessionId();
	const parentFile = ctx.sessionManager.getSessionFile();
	const model = ctx.model;
	const modelRegistry = ctx.modelRegistry;
	const systemPrompt = [...ctx.getSystemPrompt()];
	return async (input) => {
		const { anchorId, signal } = input;
		signal?.throwIfAborted();
		if (
			parentFile === undefined ||
			anchorId === undefined ||
			model === undefined
		)
			throw new Error(
				"No file-backed OMP source with a selected model was captured.",
			);
		const forkDir = path.join(
			path.dirname(parentFile),
			"forks",
			"pi-reflect-watchdog",
		);
		await mkdir(forkDir, { recursive: true, mode: 0o700 });
		signal?.throwIfAborted();
		const manager = await SessionManager.open(parentFile, forkDir, undefined, {
			throwIfMissing: true,
			suppressBreadcrumb: true,
		});
		let session: OmpSession | undefined;
		let forkFile: string | undefined;
		try {
			signal?.throwIfAborted();
			if (
				manager.getSessionId() !== parentId ||
				!manager.getBranch().some(({ id }) => id === anchorId)
			)
				throw new Error(
					"The captured OMP anchor is no longer on its source branch.",
				);
			forkFile = manager.createBranchedSession(anchorId, {
				copyArtifacts: true,
			});
			if (
				forkFile === undefined ||
				forkFile === parentFile ||
				manager.getSessionId() === parentId
			)
				throw new Error("OMP did not create a detached private fork.");
			await manager.flush();
			signal?.throwIfAborted();
			// Passing a cached model object to the SDK bypasses catalog selection.
			// A removed/disabled selection must fail, not use that stale object.
			const selected = modelRegistry.find(model.provider, model.id);
			if (selected?.provider !== model.provider || selected.id !== model.id)
				throw new Error(
					`Selected OMP model ${model.provider}/${model.id} is unavailable.`,
				);
			const guard = privateTools(input);
			({ session } = await createAgentSession({
				cwd: input.cwd,
				agentDir: input.agentDir,
				sessionManager: manager,
				model,
				modelRegistry,
				thinkingLevel: thinking,
				credentialSourceSessionId: parentId,
				systemPrompt,
				settings: Settings.isolated({ "advisor.enabled": false }),
				bindProcessState: false,
				disableExtensionDiscovery: true,
				disableModelFallback: true,
				disableServerSideFallback: true,
				cacheWarming: "off",
				noContextFiles: true,
				skills: [],
				rules: [],
				slashCommands: [],
				promptTemplates: [],
				spawns: "",
				restrictToolNames: true,
				allowRestrictedCustomTools: true,
				toolNames: guard.names,
				customTools: guard.definitions,
				preloadedPreparedExtensions: [
					{
						path: INLINE,
						resolvedPath: INLINE,
						factory: guard.bind,
						error: null,
					},
				],
			}));
			signal?.throwIfAborted();
			if (
				session.model?.id !== model.id ||
				session.model.provider !== model.provider
			)
				throw new Error(
					`OMP child selected ${session.model?.provider}/${session.model?.id} instead of ${model.provider}/${model.id}.`,
				);
			// OMP's extension API reports no effort for a non-reasoning model;
			// the child SDK may represent the same setting as `off`.
			const effectiveThinking = session.thinkingLevel;
			const equivalentOff =
				!model.reasoning &&
				thinking === undefined &&
				effectiveThinking === "off";
			if (effectiveThinking !== thinking && !equivalentOff)
				throw new Error(
					`OMP effective thinking changed from ${thinking ?? "unset"} to ${effectiveThinking ?? "unset"}.`,
				);
			const active = session.getActiveToolNames();
			if (
				active.length !== guard.names.length ||
				!guard.names.every((name) => active.includes(name))
			)
				throw new Error(
					`OMP private tools: expected ${guard.names.join(", ")}; received ${active.join(", ")}.`,
				);
			return observeChild(session, guard, signal);
		} catch (error) {
			if (session) await session.dispose().catch(() => {});
			else await manager.close().catch(() => {});
			if (forkFile !== undefined && forkFile !== parentFile) {
				throw Object.assign(
					new Error(error instanceof Error ? error.message : String(error), {
						cause: error,
					}),
					{
						name: "WatchdogForkSetupError",
						sessionFile: forkFile,
					},
				);
			}
			throw error;
		}
	};
}

function privateTools(input: ForkInput) {
	const file = path.resolve(input.resultFile);
	const limit =
		input.profile?.kind === "read-only-evidence"
			? (input.profile.maxHelperCalls ?? 10)
			: 0;
	const names = [
		"write",
		...(input.profile?.kind === "read-only-evidence" ? EVIDENCE : []),
	];
	let active = false;
	let admitted = new Map<string, string>();
	const dispatched = new Set<string>();
	let terminate = false;
	let workExhausted = false;
	let helperCalls = 0;
	let writeFailure: unknown;
	let attemptRejection: PrivateChildSession["attemptRejection"];
	const isResultPath = (target: unknown) =>
		typeof target === "string" && path.resolve(input.cwd, target) === file;
	// These schemas describe literal filesystem operations, not OMP's resource
	// router. Reject unknown options in the whole batch before dispatch.
	const localPath = z
		.string()
		.min(1)
		.refine(
			(s) =>
				!s.includes("\0") &&
				!/^[a-z][a-z0-9+.-]*:/i.test(s) &&
				!/[?&]q=/.test(s),
		);
	const readArgs = z.object({ path: localPath }).strict();
	const lsArgs = z.object({ path: localPath.optional() }).strict();
	const searchArgs = z
		.object({ pattern: z.string().min(1), path: localPath.optional() })
		.strict();
	const helperSchemas = new Map<
		string,
		{ safeParse(v: unknown): { success: boolean } }
	>([
		["read", readArgs],
		["ls", lsArgs],
		["find", searchArgs],
		["grep", searchArgs],
	]);
	const textResult = (text: string) => ({
		content: [{ type: "text" as const, text }],
		details: undefined,
	});
	const definitions = [
		{
			name: "write",
			label: "Write reflection result",
			description: "Write the reflection JSON to the designated file only.",
			parameters: z.object({ path: z.string(), content: z.string() }),
			async execute(
				id: string,
				params: { path: string; content: string },
				_onUpdate: unknown,
				_ctx: unknown,
				signal?: AbortSignal,
			) {
				try {
					if (!active || !dispatched.delete(id) || !isResultPath(params.path))
						throw new Error("Unadmitted result write.");
					await writeResult(file, params.content, signal);
					return {
						content: [{ type: "text" as const, text: "Result written." }],
						details: undefined,
					};
				} catch (error) {
					writeFailure = error;
					throw error;
				}
			},
		},
		...(names.includes("ls")
			? [
					{
						name: "read",
						label: "Read local text",
						description: "Read up to 64 KiB from a regular local text file.",
						parameters: readArgs,
						async execute(
							id: string,
							params: { path: string },
							_onUpdate: unknown,
							_ctx: unknown,
							signal?: AbortSignal,
						) {
							if (!active || !dispatched.delete(id))
								throw new Error("Unadmitted evidence call.");
							signal?.throwIfAborted();
							const h = await open(
								path.resolve(input.cwd, params.path),
								constants.O_RDONLY | constants.O_NONBLOCK,
							);
							try {
								if (!(await h.stat()).isFile())
									throw new Error("Expected a regular local file.");
								const buf = Buffer.alloc(65536);
								const { bytesRead } = await h.read(buf);
								signal?.throwIfAborted();
								return textResult(buf.toString("utf8", 0, bytesRead));
							} finally {
								await h.close();
							}
						},
					},
					{
						name: "grep",
						label: "Search local text",
						description:
							"Search a local file or directory for a regular expression.",
						parameters: searchArgs,
						async execute(
							id: string,
							params: { path?: string; pattern: string },
							_onUpdate: unknown,
							_ctx: unknown,
							signal?: AbortSignal,
						) {
							if (!active || !dispatched.delete(id))
								throw new Error("Unadmitted evidence call.");
							signal?.throwIfAborted();
							const found = await grep({
								pattern: params.pattern,
								path: path.resolve(input.cwd, params.path ?? "."),
								maxCount: 100,
								maxColumns: 300,
								signal,
							});
							return textResult(
								found.matches
									.map((m) => `${m.path}:${m.lineNumber}: ${m.line}`)
									.join("\n") || "(no matches)",
							);
						},
					},
					{
						name: "ls",
						label: "List directory",
						description: "List names in a local directory.",
						parameters: lsArgs,
						async execute(
							id: string,
							params: { path?: string },
							_onUpdate: unknown,
							_ctx: unknown,
							signal?: AbortSignal,
						) {
							if (!active || !dispatched.delete(id))
								throw new Error("Unadmitted evidence call.");
							signal?.throwIfAborted();
							const entries: string[] = [];
							for await (const entry of await opendir(
								path.resolve(input.cwd, params.path ?? "."),
							)) {
								signal?.throwIfAborted();
								entries.push(entry.name);
								if (entries.length === 500) break;
							}
							return {
								content: [
									{
										type: "text" as const,
										text: entries.join("\n") || "(empty)",
									},
								],
								details: undefined,
							};
						},
					},
					{
						// OMP's native find runs a second model. Keep this profile's
						// local filename-glob behavior instead.
						name: "find",
						label: "Find paths",
						description: "Find local paths matching a glob pattern.",
						parameters: searchArgs,
						async execute(
							id: string,
							params: { pattern: string; path?: string },
							_onUpdate: unknown,
							_ctx: unknown,
							signal?: AbortSignal,
						) {
							if (!active || !dispatched.delete(id))
								throw new Error("Unadmitted evidence call.");
							signal?.throwIfAborted();
							const matches: string[] = [];
							for await (const match of glob(params.pattern, {
								cwd: path.resolve(input.cwd, params.path ?? "."),
							})) {
								signal?.throwIfAborted();
								matches.push(match);
								if (matches.length === 500) break;
							}
							return {
								content: [
									{
										type: "text" as const,
										text: matches.join("\n") || "(no matches)",
									},
								],
								details: undefined,
							};
						},
					},
				]
			: []),
	];
	return {
		names,
		definitions,
		bind(pi: ExtensionAPI) {
			pi.on("context", (event) =>
				input.projectContext === undefined
					? undefined
					: {
							messages: input.projectContext(
								event.messages as Parameters<
									NonNullable<ForkInput["projectContext"]>
								>[0],
							) as typeof event.messages,
						},
			);
			pi.on("assistant_message", (event) => {
				admitted.clear();
				dispatched.clear();
				terminate = false;
				if (
					!active ||
					event.message.stopReason === "aborted" ||
					event.message.stopReason === "error"
				)
					return;
				const calls = event.message.content.filter(
					(part) => part.type === "toolCall",
				);
				const writes = calls.filter((call) => call.name === "write");
				const write = writes[0];
				if (event.message.stopReason === "length") {
					attemptRejection = "truncated-response";
				} else if (writes.length > 1) {
					attemptRejection = "multiple-submissions";
				} else if (write && calls.length > 1) {
					attemptRejection = "mixed-submission";
				} else if (write) {
					if (
						typeof write.arguments?.path !== "string" ||
						typeof write.arguments?.content !== "string"
					) {
						attemptRejection = "invalid-arguments";
					} else if (!isResultPath(write.arguments.path)) {
						attemptRejection = "wrong-destination";
					} else {
						admitted.set(write.id, write.name);
						terminate = true;
						return;
					}
				} else if (calls.length === 0) {
					attemptRejection = "missing-submission";
					return;
				} else if (
					!calls.every(
						(call) => EVIDENCE.has(call.name) && names.includes(call.name),
					)
				) {
					attemptRejection = "forbidden-tool";
				} else if (
					!calls.every(
						(call) =>
							helperSchemas.get(call.name)?.safeParse(call.arguments).success,
					)
				) {
					attemptRejection = "invalid-arguments";
				} else if (
					new Set(calls.map(({ id }) => id)).size !== calls.length ||
					new Set(
						calls.map(({ name, arguments: args }) =>
							JSON.stringify([name, args]),
						),
					).size !== calls.length
				) {
					attemptRejection = "duplicate-evidence";
				} else if (calls.length > limit - helperCalls) {
					attemptRejection = "evidence-budget";
				} else {
					admitted = new Map(calls.map(({ id, name }) => [id, name]));
					return;
				}
				terminate = true;
			});
			pi.on("tool_call", (event) => {
				const evidence = EVIDENCE.has(event.toolName);
				if (
					!active ||
					admitted.get(event.toolCallId) !== event.toolName ||
					(evidence &&
						(!helperSchemas.get(event.toolName)?.safeParse(event.input)
							.success ||
							helperCalls >= limit))
				)
					return {
						block: true,
						reason: "Private tool batch was not admitted.",
					};
				admitted.delete(event.toolCallId);
				dispatched.add(event.toolCallId);
				if (evidence) {
					helperCalls += 1;
					workExhausted =
						input.finishOnHelperExhaustion === true && helperCalls === limit;
				}
			});
		},
		begin() {
			active = true;
			terminate = false;
			workExhausted = false;
			writeFailure = undefined;
			attemptRejection = undefined;
			admitted.clear();
			dispatched.clear();
		},
		end() {
			active = false;
			admitted.clear();
			dispatched.clear();
		},
		get terminate() {
			return active && terminate;
		},
		get attemptRejection() {
			return attemptRejection;
		},
		get writeFailure() {
			return writeFailure;
		},
		get helperCalls() {
			return helperCalls;
		},
		get workExhausted() {
			return workExhausted;
		},
		get resultOnly() {
			return (
				input.finishOnHelperExhaustion === true &&
				input.profile?.kind === "read-only-evidence" &&
				helperCalls >= limit
			);
		},
	};
}

function observeChild(
	session: OmpSession,
	guard: ReturnType<typeof privateTools>,
	signal?: AbortSignal,
): PrivateChildSession {
	const listeners = new Set<Parameters<PrivateChildSession["subscribe"]>[0]>();
	const emit = (
		event: Parameters<Parameters<PrivateChildSession["subscribe"]>[0]>[0],
	) => {
		for (const listener of listeners) listener(event);
	};
	const off = session.subscribe((event) => emit({ ...event }));
	// A terminal batch can finish normally without asking the model to
	// acknowledge its tool result. This is not an abort of the SDK session.
	const removeGate = session.agent.addBeforeModelCall(() =>
		guard.terminate || guard.workExhausted ? { stop: true } : undefined,
	);
	return {
		async prompt(text) {
			signal?.throwIfAborted();
			if (guard.resultOnly && session.getActiveToolNames().length !== 1) {
				await session.setActiveToolsByName(["write"]);
				signal?.throwIfAborted();
			}
			guard.begin();
			try {
				await session.prompt(text, {
					runCommands: false,
					expandPromptTemplates: false,
					throwOnDrop: true,
				});
				if (guard.writeFailure !== undefined) throw guard.writeFailure;
			} finally {
				guard.end();
				emit({ type: "agent_settled" });
			}
		},
		abort: () => session.abort({ reason: "Private reflection cancelled" }),
		async dispose() {
			removeGate();
			off();
			listeners.clear();
			await session.dispose();
		},
		subscribe(listener) {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},
		get messages() {
			return session.messages as unknown as PrivateChildSession["messages"];
		},
		get sessionFile() {
			return session.sessionManager.getSessionFile();
		},
		get sessionId() {
			return session.sessionManager.getSessionId();
		},
		get modelId() {
			return session.model?.id;
		},
		get inheritedProvider() {
			return session.model?.provider;
		},
		get helperCalls() {
			return guard.helperCalls;
		},
		get workExhausted() {
			return guard.workExhausted;
		},
		get attemptRejection() {
			return guard.attemptRejection;
		},
	};
}
