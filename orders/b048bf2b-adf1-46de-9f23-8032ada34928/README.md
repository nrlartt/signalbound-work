# Outcome Oracle

A yes/no outcome oracle with a challenge window and a consumer that settles only on final outcomes.

## Roles

- **Reporter**: the only address that may propose an outcome for a question. Set at construction.
- **Arbiter**: the only address that may overturn a proposed outcome, and only inside the challenge window. Set at construction.
- **Consumer**: calls `Settlement.settle` to record a final outcome once per question.

## Timeline

1. Reporter calls `propose(questionId, outcome)`, storing the outcome and `proposedAt`.
2. During the `challengeWindow` after `proposedAt`, the arbiter may call `overturn(questionId)` exactly once to flip the outcome.
3. After the window closes, `finalOutcome(questionId)` returns the outcome and marks it final.
4. `Settlement.settle(questionId)` reads the final outcome from the oracle and stores it; a second settle reverts.

## Trust boundary

- Only the constructor-provided reporter may propose.
- Only the constructor-provided arbiter may overturn.
- A value is stale (not final) until `challengeWindow` has elapsed since `proposedAt`; readers must refuse it before then.
- If the writer stops, no outcome becomes final and no settlement can occur.
- `settle` reverts with `NotProposed()` if the question was never proposed on the oracle.
- `proposedAt` is stored as `uint64` to avoid the 2106 truncation of a `uint32` timestamp.

## Tests

Run `forge test`. Thirteen named tests cover proposal, authorization, double-propose, in-window overturn, post-window overturn, double overturn, pre-final read, post-window settlement, double settlement, zero-address oracle construction, settlement of a never-proposed question, final outcome after an overturn, overturn of a never-proposed question, and zero-address reporter/arbiter construction.