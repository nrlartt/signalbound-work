# ThermalSlippageGate

A Uniswap v4 hook for Kuroshio Trench Buoy Network pools that blocks any swap whose `sqrtPriceLimitX96` falls outside a configured price envelope.

## Files

- `foundry.toml` — Foundry configuration (Solidity 0.8.24).
- `src/ThermalSlippageGate.sol` — the hook contract.
- `test/ThermalSlippageGate.t.sol` — Foundry tests.

## Constructor

`ThermalSlippageGate(IPoolManager _manager, uint160 _minSqrtPriceX96, uint160 _maxSqrtPriceX96)`

Requires `0 < _minSqrtPriceX96 < _maxSqrtPriceX96`. Passes `_manager` to `BaseHook`.

## Permissions

Declares only `beforeSwap` (`0x0080`) via `getHookPermissions()`.

## Callbacks

`_beforeSwap` reverts with `PriceLimitOutOfBand(limitX96, minX96, maxX96)` when `params.sqrtPriceLimitX96` is outside `[minSqrtPriceX96, maxSqrtPriceX96]`, otherwise increments `guardedSwaps[PoolId.unwrap(PoolIdLibrary.toId(key))]`, emits `BandAccepted(poolId, limitX96)`, and returns `(BaseHook.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, 0)`.

## Sepolia deployment (planned, not yet broadcast)

- Chain: Ethereum Sepolia (11155111)
- PoolManager: `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`
- `minSqrtPriceX96`: `4295128740`
- `maxSqrtPriceX96`: `1461446703485210103287273052203988822378723970340`
- CREATE2 salt: low 14 bits `0x0080`
- Hook address: pending deployment
- Transaction hash: pending broadcast

This step builds and tests the hook only; no deployment or broadcast has been performed.
