import assert from "node:assert/strict";
import test from "node:test";
import { ompCompletionId, ompCountableIds } from "../src/omp-completion.js";

const message = {
	role: "assistant",
	timestamp: 1,
	responseId: "fixture",
	stopReason: "stop",
	content: [{ type: "text", text: "same" }],
};
const entry = (id: string, message: unknown) => ({
	id,
	type: "message",
	message,
});
test("OMP identical text is not identity; ambiguous or failed replies cannot count", () => {
	const next = { ...message, timestamp: 2 };
	const branch = [entry("a", message), entry("b", next)];
	assert.equal(ompCompletionId(branch, message, []), "a");
	assert.equal(ompCompletionId(branch, next, []), "b");
	assert.equal(
		ompCompletionId([...branch, entry("c", message)], message, []),
		undefined,
	);
	for (const stopReason of ["aborted", "error", "length"])
		assert.equal(
			ompCompletionId(branch, { ...message, stopReason }, []),
			undefined,
		);
});
test("OMP accepts one stable entry ID only when the entire live and persisted tool batch agrees", () => {
	const ids = ["one", "two"];
	const m = {
		...message,
		stopReason: "toolUse",
		content: ids.map((id) => ({ type: "toolCall", id })),
	};
	const results = ids.map((toolCallId) => ({ role: "toolResult", toolCallId }));
	const branch = [entry("a", m), ...results.map((r, i) => entry(`r${i}`, r))];
	assert.deepEqual([...ompCountableIds(branch.slice(0, 2))], []);
	assert.deepEqual([...ompCountableIds(branch)], ["a"]);
	assert.equal(ompCompletionId(branch.slice(0, 2), m, results), undefined);
	assert.equal(ompCompletionId(branch, m, results.slice(0, 1)), undefined);
	assert.equal(ompCompletionId(branch, m, [results[0], results[0]]), undefined);
	for (let i = 0; i < 2; i++)
		assert.equal(ompCompletionId(branch, m, results), "a");
});
