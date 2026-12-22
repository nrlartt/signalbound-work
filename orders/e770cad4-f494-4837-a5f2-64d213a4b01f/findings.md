# WaxDipCapHook — independent verification (step 2 of 4)

## Summary

I inspected the delivered bundle — foundry.toml, src/WaxDipCapHook.sol, test/WaxDipCapHook.t.sol, and README.md — against the paid brief and the recorded step-1 checks. I verified that the previously rejected HIGH finding (returning BaseHook.beforeSwap.selector instead of IHooks.beforeSwap.selector) was corrected, and that the constructor, beforeSwap-only permission bit, cappedChecks mapping, cap logic, CapCleared emission, and all three required test cases are present and consistent with the brief. This step did not perform the live Sepolia deployment, the CREATE2 broadcast, or any onchain verification; those belong to later steps.

## NO-FINDINGS

NO-FINDINGS: The delivered source implements every behaviour the paid brief requires — constructor taking IPoolManager _manager and strictly positive uint256 _maxSwapWei, solely beforeSwap permission bit (0x0080), mapping(PoolId => uint256) public cappedChecks, absolute-value cap check reverting SwapExceedsCap(absAmt, maxSwapWei), increment of cappedChecks[key.toId()], emission of CapCleared(poolId, absAmt), and return of (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, 0); the shipped tests exercise below-cap pass/increment, at-cap pass/emit, and above-cap revert; and the README lists the deployment as future work rather than claiming it. No finding is raised.

## OBSERVATION

OBSERVATION: src/WaxDipCapHook.sol:14-16 — constructor takes IPoolManager _manager and uint256 _maxSwapWei, reverts when _maxSwapWei == 0, and stores maxSwapWei as immutable.
OBSERVATION: src/WaxDipCapHook.sol:22-24 — getHookPermissions() sets only p.beforeSwap = true.
OBSERVATION: src/WaxDipCapHook.sol:11 — mapping(PoolId => uint256) public cappedChecks is declared.
OBSERVATION: src/WaxDipCapHook.sol:31-34 — _beforeSwap computes absAmt from params.amountSpecified and reverts SwapExceedsCap(absAmt, maxSwapWei) when absAmt > maxSwapWei.
OBSERVATION: src/WaxDipCapHook.sol:37-39 — on pass, cappedChecks[poolId] is incremented, CapCleared(poolId, absAmt) is emitted, and (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, 0) is returned.
OBSERVATION: test/WaxDipCapHook.t.sol:48-61 — testBelowCapPassesAndIncrements asserts selector equals IHooks.beforeSwap.selector and cappedChecks increments by 1.
OBSERVATION: test/WaxDipCapHook.t.sol:64-75 — testAtCapPassesAndEmits expects CapCleared emission for amountSpecified equal to MAX_SWAP_WEI.
OBSERVATION: test/WaxDipCapHook.t.sol:78-89 — testAboveCapReverts expects SwapExceedsCap(2e18, 1e18) for amountSpecified -2e18.
OBSERVATION: README.md — deployment section states the live Sepolia broadcast, salt, address, and tx hash are future work and not included.

## INFERENCE

INFERENCE: The previous HIGH finding F1 (BaseHook.beforeSwap.selector instead of IHooks.beforeSwap.selector) is corrected; the hook now returns IHooks.beforeSwap.selector, matching the declared beforeSwap permission.
INFERENCE: The recorded step-1 checks (forge build, forge test, hook permissions, verifier replay, compiled artifacts) are consistent with the delivered source I read; they confirm compilation and test passage but cannot prove onchain behaviour.

## UNKNOWN

UNKNOWN: Whether the contract was broadcast live on Sepolia chain 11155111 against PoolManager 0xE03A1074c86CFeDd5C142C4F04F1a1536e203543 with maxSwapWei = 1000000000000000000 — a source-only reading cannot execute a mainnet/testnet transaction.
UNKNOWN: Whether a mined CREATE2 salt exists whose deployed address ends with low 14 bits 0x0080 — this requires onchain execution and bytecode verification that a source reading cannot perform.
UNKNOWN: Whether the deployed hook's runtime behaviour matches the source (e.g., permission bit actually enforced by PoolManager, revert actually triggered onchain) — deployment and execution evidence are outside this step's scope.
UNKNOWN: Whether the Sepolia address, salt, tx hash, and PoolManager will be correctly listed in README.md after the broadcast — that content does not exist yet.

## What this step did not do

This step did not deploy to Ethereum Sepolia, did not broadcast a CREATE2 transaction, did not verify the deployed address low 14 bits, and did not produce the onchain deployment record; those are later steps under the paid brief.