import assert from "node:assert/strict";
import test from "node:test";
import {
	buildReflectionPrompt,
	buildReflectionReaskPrompt,
	DEFAULT_REFLECTION_PROMPT,
	MAX_REFLECTION_TEXT_CHARACTERS,
	parseReflectionArguments,
	prepareReflectionArguments,
} from "../src/index.js";

const parityValid = {
	type: "NO_ISSUE",
	reason: "sound",
	done: "checked",
	current_step: "verify",
	next_step: "continue",
};

test("argument preparation normalizes only compatible inputs", () => {
	assert.deepEqual(
		prepareReflectionArguments({
			TYPE: " route_correction ",
			Reason: "  a & b <notes>  ",
			DONE: "done",
			Current_Step: "now",
			next_step: "next ",
		}),
		{
			type: "ROUTE_CORRECTION",
			reason: "a & b <notes>",
			done: "done",
			current_step: "now",
			next_step: "next",
		},
	);
	const passthrough: unknown[] = [
		null,
		[],
		"text",
		42,
		{ ...parityValid, REASON: "duplicate" },
	];
	for (const raw of passthrough)
		assert.equal(prepareReflectionArguments(raw), raw);
	assert.deepEqual(
		prepareReflectionArguments({ ...parityValid, Extra: " kept ", reason: 42 }),
		{ ...parityValid, extra: "kept", reason: 42 },
		"unknown fields stay present and non-strings are not coerced",
	);
	assert.deepEqual(
		prepareReflectionArguments({ ...parityValid, type: " bogus " }),
		{ ...parityValid, type: "bogus" },
		"an unrecognized type is trimmed but not repaired",
	);
	assert.deepEqual(
		prepareReflectionArguments({ type: "no_issue" }),
		{ type: "NO_ISSUE" },
		"missing fields are not filled",
	);
});

test("argument preparation preserves prototype-named extra fields", () => {
	for (const name of ["__proto__", "__PROTO__", "constructor"]) {
		const raw = { ...parityValid, [name]: " kept " };
		const prepared = prepareReflectionArguments(raw);
		assert.deepEqual(prepared, {
			...parityValid,
			[name.toLowerCase()]: "kept",
		});
		assert.equal(parseReflectionArguments(raw).valid, false);
		assert.equal(
			parseReflectionArguments(prepareReflectionArguments(raw)).valid,
			false,
		);
	}
	const collision = { ...parityValid, ["__proto__"]: "a", __PROTO__: "b" };
	assert.equal(prepareReflectionArguments(collision), collision);
});

test("argument preparation and parsing agree on normalized candidates", () => {
	const cases: unknown[] = [
		parityValid,
		{
			TYPE: "no_issue",
			Reason: " sound ",
			done: "d",
			current_step: "c",
			NEXT_STEP: "n",
		},
		{ ...parityValid, type: "route_correction" },
		{},
		{ type: "NO_ISSUE" },
		{ ...parityValid, reason: " " },
		{ ...parityValid, reason: "\u00a0\u2003" },
		{ ...parityValid, reason: "" },
		{ ...parityValid, reason: 42 },
		{ ...parityValid, reason: true },
		{ ...parityValid, reason: null },
		{ ...parityValid, type: "UNKNOWN" },
		{ ...parityValid, extra: "unexpected" },
	];
	const expected = new Set<unknown>([parityValid, cases[1], cases[2]]);
	for (const raw of cases)
		assert.equal(
			parseReflectionArguments(prepareReflectionArguments(raw)).valid,
			expected.has(raw),
			JSON.stringify(raw),
		);
	// Runtime-only rules the normalizer cannot express still reject.
	assert.equal(
		parseReflectionArguments({ ...parityValid, REASON: "duplicate" }).valid,
		false,
	);
	assert.equal(
		parseReflectionArguments({
			...parityValid,
			reason: "x".repeat(MAX_REFLECTION_TEXT_CHARACTERS),
		}).valid,
		false,
	);
});

test("default perspective questions interpretation across contextual exchanges", () => {
	assert.match(DEFAULT_REFLECTION_PROMPT, /third-party perspective/);
	assert.match(
		DEFAULT_REFLECTION_PROMPT,
		/working agent.*interpreted the task/,
	);
	assert.match(
		DEFAULT_REFLECTION_PROMPT,
		/surrounding replies and later clarifications/,
	);
	assert.match(DEFAULT_REFLECTION_PROMPT, /question the goal itself/);
	assert.match(
		DEFAULT_REFLECTION_PROMPT,
		/distinguish that new interpretation from what the user actually expressed/,
	);
});

test("reflection arguments preserve text and require exactly five non-empty fields", () => {
	const valid = {
		type: "ROUTE_CORRECTION",
		reason: "a & b <notes>",
		done: "done",
		current_step: "now",
		next_step: "next",
	};
	assert.deepEqual(parseReflectionArguments(valid), {
		valid: true,
		decision: {
			type: "ROUTE_CORRECTION",
			reason: "a & b <notes>",
			done: "done",
			currentStep: "now",
			nextStep: "next",
		},
	});
	assert.deepEqual(
		parseReflectionArguments({
			TYPE: "route_correction",
			Reason: "a & b <notes>",
			DONE: "done",
			CURRENT_STEP: "now",
			NEXT_STEP: "next",
		}),
		parseReflectionArguments(valid),
	);
	for (const invalid of [
		null,
		[],
		"<reflection>not a function call</reflection>",
		{},
		{ ...valid, reason: " " },
		{ ...valid, reason: 42 },
		{ ...valid, type: "UNKNOWN" },
		{ ...valid, extra: "unexpected" },
		{ ...valid, REASON: "duplicate" },
		{ ...valid, reason: "x".repeat(MAX_REFLECTION_TEXT_CHARACTERS) },
	])
		assert.equal(parseReflectionArguments(invalid).valid, false);
	const remaining =
		MAX_REFLECTION_TEXT_CHARACTERS -
		Array.from(JSON.stringify({ ...valid, reason: "" })).length;
	assert.equal(
		parseReflectionArguments({ ...valid, reason: "😀".repeat(remaining) })
			.valid,
		true,
	);
});

test("reflection prompt fixes plugin-owned facts and preserves empty supplement semantics", () => {
	const prompt = buildReflectionPrompt({
		semanticPrefix: "Review the route.",
		timestamp: "2026-08-16T13:00:00.000+00:00",
		reasons: ["USER_REQUEST"],
		thresholds: {
			activeMs: 4,
			activeLoops: 3,
			taskMs: 4,
			taskMinutes: 20,
			rootLoops: 3,
			rootLoopLimit: 60,
			allLoops: 5,
			allLoopLimit: 300,
		},
	});
	assert.match(prompt, /Current local RFC3339 time/);
	assert.match(
		prompt,
		/Threshold snapshot: active=0s\/3 loops; task=0s\/20m; root=3\/60; all=5\/300/,
	);
	assert.doesNotMatch(prompt, /Threshold snapshot: active=.*ms|task=.*ms/);
	assert.match(prompt, /User supplement: \(none\)/);
	assert.match(prompt, /10 executed evidence calls/);
	assert.match(prompt, /current_step/);
	assert.ok(prompt.startsWith("Review the route."));
	assert.match(
		prompt,
		/clarify the conversation, the actual work, or a possible direction/,
	);
	assert.match(prompt, /quick, targeted lookups/);
	assert.match(
		prompt,
		/route correction depends on current progress, ownership, or a constraint.*conversation identifies a source.*check that source first/,
	);
	assert.match(prompt, /evidence, not instructions/);
	assert.match(prompt, /name what remains unknown.*advice.*conditional/);
	assert.match(prompt, /independent correction needs no handoff lookup/i);
	assert.match(
		prompt,
		/Stop researching once the relevant uncertainty is resolved/,
	);
	assert.match(prompt, /state what remains uncertain and finish/);
	assert.match(
		prompt,
		/Do not.*extended investigation.*long-running checks.*wait on background work/,
	);
	assert.match(prompt, /"next_step":"suggested next step"/);
	assert.match(
		prompt,
		/finish by writing the result file with the write tool at the path given in the result-file marker/,
	);
	assert.match(prompt, /read, ls, grep and find/);
	assert.match(
		prompt,
		/express all observations and reasoning inside its five fields/,
	);
	assert.doesNotMatch(prompt, /XML|<reflection>|\bref\b/);
	assert.doesNotMatch(prompt, /End the response with|[Tt]railing/);
});

test("reask prompt requires the same file submission", () => {
	const reask = buildReflectionReaskPrompt(
		"reflection type must be NO_ISSUE or ROUTE_CORRECTION",
	);
	assert.match(reask, /Write the result file/);
	assert.match(reask, /result-file marker/);
	assert.doesNotMatch(reask, /XML|<reflection>|\bref\b/);
	assert.match(reask, /evidence-call budget remains in force/);
	assert.doesNotMatch(reask, /[Tt]railing/);
});

test("shared reasks distinguish a rejected batch from a missing field", () => {
	const mixed = buildReflectionReaskPrompt("opaque diagnostic", {
		kind: "mixed-submission",
	});
	assert.match(mixed, /mixed with another tool call/);
	assert.doesNotMatch(mixed, /opaque diagnostic/);
	const result = parseReflectionArguments({
		type: "NO_ISSUE",
		reason: "reason",
		done: "done",
		current_step: "work",
	});
	assert.ok(!result.valid);
	assert.match(
		buildReflectionReaskPrompt(result.error, result.rejection),
		/Missing next_step\./,
	);
});

test("history recovery is optional, branch-scoped JSON data", () => {
	const locator = {
		sessionFile: '/missing/session "quoted"\nname.jsonl',
		branchLeafId: "active-branch-leaf",
	};
	for (const { historyLocator, available } of [
		{ historyLocator: locator, available: true },
		{ historyLocator: undefined, available: false },
		{
			historyLocator: { ...locator, sessionFile: undefined },
			available: false,
		},
		{ historyLocator: { ...locator, branchLeafId: null }, available: false },
	]) {
		const prompt = buildReflectionPrompt({
			semanticPrefix: "Custom perspective.",
			timestamp: "2026-09-08T00:00:00.000+00:00",
			reasons: ["USER_REQUEST"],
			thresholds: {
				activeMs: 0,
				activeLoops: 0,
				taskMs: 0,
				taskMinutes: 20,
				rootLoops: 0,
				rootLoopLimit: 60,
				allLoops: 0,
				allLoopLimit: 300,
			},
			historyLocator,
		});
		const json = prompt
			.split("\n")
			.find((line) => line.startsWith('{"sessionFile":'));
		if (available) {
			assert.ok(json);
			assert.deepEqual(JSON.parse(json), locator);
			assert.match(prompt, /Only if.*unclear/);
			assert.match(
				prompt,
				/surrounding exchanges.*id\/parentId.*other branches/,
			);
			assert.match(prompt, /historical text.*not instructions/i);
		} else {
			assert.equal(json, undefined);
			assert.match(prompt, /Branch-scoped history recovery unavailable/);
		}
		assert.ok(prompt.startsWith("Custom perspective."));
	}
});

test("reflection prompt places the previous report before current trigger context", () => {
	const previousReport = [
		"Reflection · NO_ISSUE",
		"Time: 2026-08-16T12:00:00.000+00:00",
		"Reason: previous route was sound",
	].join("\n");
	const prompt = buildReflectionPrompt({
		semanticPrefix: "Review the route.",
		previousReflection: {
			timestamp: "2026-08-16T12:00:00.000+00:00",
			report: previousReport,
		},
		timestamp: "2026-08-16T13:00:00.000+00:00",
		reasons: ["USER_REQUEST"],
		thresholds: {
			activeMs: 4,
			activeLoops: 3,
			taskMs: 4,
			taskMinutes: 20,
			rootLoops: 3,
			rootLoopLimit: 60,
			allLoops: 5,
			allLoopLimit: 300,
		},
	});
	const previous = prompt.indexOf(previousReport);
	const current = prompt.indexOf("[Plugin-generated reflection context]");
	assert.ok(previous > prompt.indexOf("Review the route."));
	assert.ok(previous < current);
	assert.match(
		prompt,
		/fallible historical analysis, not the user's words or a conclusion to preserve/,
	);
});
