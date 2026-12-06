## 1. Specify the prompt contract

- [x] 1.1 Add focused assertions in `test/reflection-protocol.test.ts` for the shared rendered guidance: check a designated source only for a material state premise; if unresolved, state the uncertainty and qualify the advice. Render with a custom perspective too. Run `npm exec -- tsx --test test/reflection-protocol.test.ts` and confirm the new assertions fail on the missing guidance.

## 2. Add the narrow rule

- [x] 2.1 Add the guidance beside the quick-lookup instructions in `buildReflectionPrompt()` in `src/reflection-protocol.ts`. Read the rendered wording against all three delta-spec scenarios: the record supplies evidence rather than instructions, unavailable evidence does not justify a categorical reroute, and an independent correction needs no handoff lookup. Run the focused test from 1.1 and `npm run check`; both must pass without changes to the runtime or result contract.
