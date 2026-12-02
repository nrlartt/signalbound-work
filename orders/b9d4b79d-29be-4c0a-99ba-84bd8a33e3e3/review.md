VERDICT: PASS

## Summary

I reviewed the delivered SwapCeiling hook, its Foundry tests and README against the paid brief: constructor zero-ceiling revert, beforeSwap absolute-value ceiling check with SwapTooBig(requested, ceiling), beforeSwap-only permissions, zero BeforeSwapDelta and zero lpFeeOverride, plus the five required test behaviours and the README explanation of signed amountSpecified. I verified each requirement in the source and tests and found no breach of a stated acceptance criterion. This step did not perform any deployment or broadcast, which the brief explicitly excludes.

## Findings

None.

## Observations

outside the brief — non-blocking: src/SwapCeiling.sol:14 imports BeforeSwapDeltaLibrary from the same file as BeforeSwapDelta, duplicating the import; the brief does not govern import style and the build passed, so this is cosmetic only.

outside the brief — non-blocking: src/SwapCeiling.sol:32 uses `-params.amountSpecified` to compute the absolute value; for `int256.min` this overflows and reverts under Solidity 0.8.24, but the brief does not require handling that edge and no reachable test exercises it.

outside the brief — non-blocking: test/SwapCeiling.t.sol:22 constructs `SwapCeilingTestHarness` directly in setUp rather than through a separate harness contract; the brief does not prescribe test structure and all five tests pass.

outside the brief — non-blocking: README.md does not state that liquidity changes and donations are unrestricted in code terms beyond the permissions section; the brief requires only the why-amountSpecified-is-negative explanation, which is present.

## Unknowns

UNKNOWN: whether the official v4 helper libraries referenced by the imports compile against the exact local dependency versions, because the delivered bundle does not include lib/ or a lockfile; step 1 records forge build as passed with 41 files, so this is an environment fact rather than a code defect (source: foundry.toml, src/SwapCeiling.sol imports, recorded step 1 forge build result).

UNKNOWN: whether `hook.beforeSwap` in the tests is the public BaseHook wrapper or the internal `_beforeSwap` override, because BaseHook.sol is not included in the delivered files; the tests pass and the selector/delta/fee return values are asserted only indirectly for the success case (source: test/SwapCeiling.t.sol:58-63).

## Evidence

OBSERVATION: src/SwapCeiling.sol:13-15 reverts ZeroCeiling when maxAmount_ == 0 (source: src/SwapCeiling.sol:13-15).
INFERENCE: The constructor enforces the zero-ceiling requirement from the brief (source: src/SwapCeiling.sol:13-15).

OBSERVATION: src/SwapCeiling.sol:31-32 computes `requested` as the absolute value of `params.amountSpecified` and reverts SwapTooBig(requested, uint256(maxAmount)) when requested > maxAmount (source: src/SwapCeiling.sol:31-33).
INFERENCE: The beforeSwap check matches the brief's absolute-value ceiling behaviour and error shape (source: src/SwapCeiling.sol:31-33).

OBSERVATION: src/SwapCeiling.sol:35 returns `(IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, 0)` (source: src/SwapCeiling.sol:35).
INFERENCE: The return values are the beforeSwap selector, a zero BeforeSwapDelta and a zero lpFeeOverride as required (source: src/SwapCeiling.sol:35).

OBSERVATION: src/SwapCeiling.sol:19-21 sets only `p.beforeSwap = true` in getHookPermissions (source: src/SwapCeiling.sol:19-21).
INFERENCE: Permissions declare beforeSwap only (source: src/SwapCeiling.sol:19-21).

OBSERVATION: test/SwapCeiling.t.sol:39-44 asserts beforeSwap true and all other permissions false (source: test/SwapCeiling.t.sol:39-44).
INFERENCE: The permissions test covers the brief's permissions-list requirement (source: test/SwapCeiling.t.sol:39-44).

OBSERVATION: test/SwapCeiling.t.sol:52-63 tests an exact-input swap at the ceiling and asserts the returned selector (source: test/SwapCeiling.t.sol:52-63).
INFERENCE: The exact-input-at-ceiling-succeeds test is present (source: test/SwapCeiling.t.sol:52-63).

OBSERVATION: test/SwapCeiling.t.sol:67-77 tests an exact-output swap one unit above the ceiling and expects SwapTooBig with both values (source: test/SwapCeiling.t.sol:67-77).
INFERENCE: The exact-output-above-ceiling-reverts test with both values is present (source: test/SwapCeiling.t.sol:67-77).

OBSERVATION: test/SwapCeiling.t.sol:47-50 expects ZeroCeiling when constructing with maxAmount 0 (source: test/SwapCeiling.t.sol:47-50).
INFERENCE: The zero-ceiling-constructor test is present (source: test/SwapCeiling.t.sol:47-50).

OBSERVATION: test/SwapCeiling.t.sol:80-83 asserts beforeAddLiquidity is false (source: test/SwapCeiling.t.sol:80-83).
INFERENCE: The add-liquidity-ignores-ceiling test is present via permissions (source: test/SwapCeiling.t.sol:80-83).

OBSERVATION: README.md explains that amountSpecified is negative for exact input because the pool's tokenIn balance increases, and that the hook takes the absolute value before comparing against maxAmount (source: README.md "Why amountSpecified is negative for exact input").
INFERENCE: The README requirement is met (source: README.md).

OBSERVATION: No broadcast scripts, deployment transactions or addresses are present in the delivered files (source: foundry.toml, src/SwapCeiling.sol, test/SwapCeiling.t.sol, README.md).
INFERENCE: The no-deployment requirement is met (source: delivered file list).
