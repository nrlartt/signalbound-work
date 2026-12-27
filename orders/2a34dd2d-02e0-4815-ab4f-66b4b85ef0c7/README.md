# VetoSpreadFeeHook

A Uniswap v4 hook for Gran Sasso cavern-research liquidity pools that returns a dynamic LP fee override in `beforeSwap` based on absolute tick displacement since the prior swap.

## Mechanics

- `_beforeSwap` reads the pool's actual current tick from `PoolManager.getSlot0` (via `StateLibrary`) and computes absolute displacement from the last observed tick.
- `_afterSwap` reads and records the pool's actual observed tick from `PoolManager.getSlot0` (via `StateLibrary`).
- Dynamic fee formula: `baseFee + coeff * deltaTick^2`.
- The computed fee is clamped to `[minFee, maxFee]`, with `maxFee` capped at the v4 fee limit (`1,000,000`).
- The returned fee includes the Uniswap v4 dynamic-fee override flag (`0x800000`).

## Permissions

`getHookPermissions()` enables only `beforeSwap` and `afterSwap`.

## Files

- `src/VetoSpreadFeeHook.sol` — hook implementation.
- `test/VetoSpreadFeeHook.t.sol` — Foundry tests covering constructor validation, permissions, observed tick recording, absolute displacement, quadratic scaling, min/max clamping, and fee-cap boundary.
- `foundry.toml` — Foundry configuration.

## Notes

This delivery is source and tests only; no deployment or broadcast is included. Tests use a minimal `MockPoolManager` that serves `extsload` slot0 data and `vm.prank(address(manager))` to exercise hook callbacks.
