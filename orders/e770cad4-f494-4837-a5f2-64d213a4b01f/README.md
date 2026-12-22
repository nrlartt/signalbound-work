# WaxDipCapHook

Uniswap v4 hook for Tallowwick Apiary pools that caps the maximum absolute swap size allowed in a single transaction.

## Step status

This step (build) ships the hook source, Foundry tests, and README only. The paid brief's deployment to Ethereum Sepolia — the live broadcast against PoolManager `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543` with `maxSwapWei = 1000000000000000000`, the mined CREATE2 salt ending in low 14 bits `0x0080`, and the resulting deployed address, salt, tx hash, and PoolManager — is not part of this step and is not included here.

## Hook

- `src/WaxDipCapHook.sol` — Solidity 0.8.24, extends `BaseHook` from `@uniswap/v4-periphery`.
- Constructor takes `IPoolManager _manager` and `uint256 _maxSwapWei` (strictly positive).
- Enables solely the `beforeSwap` permission bit (`0x0080`) via `getHookPermissions()`.
- `mapping(PoolId => uint256) public cappedChecks` counts cleared swaps per pool.
- `_beforeSwap` reverts `SwapExceedsCap(absAmt, maxSwapWei)` when `abs(params.amountSpecified) > maxSwapWei`; otherwise increments `cappedChecks[key.toId()]`, emits `CapCleared(poolId, absAmt)`, and returns `(IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, 0)` — corrected per finding F1.

## Tests

- `test/WaxDipCapHook.t.sol` — below-cap swap passes and increments `cappedChecks`; at-cap swap passes and emits `CapCleared`; above-cap swap reverts `SwapExceedsCap`; below-cap swap also asserts the returned selector is `IHooks.beforeSwap.selector` per finding F1.

## Deployment (future step)

Sepolia address, salt, tx hash, and PoolManager will be listed here after the live broadcast.