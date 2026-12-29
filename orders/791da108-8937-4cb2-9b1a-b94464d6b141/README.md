# TerraceStepFeeHook

A code-only Foundry project for a Uniswap v4 hook that overrides the dynamic LP fee based on the distance between the pool's current tick and a reference tick captured at initialization.

## Fee bands

- Distance within 100 ticks of the reference tick: 0.05% (`500`)
- Distance within 500 ticks of the reference tick: 0.30% (`3000`)
- Distance beyond 500 ticks of the reference tick: 1.00% (`10000`)

## Behavior

- `afterInitialize` stores the reference tick per pool.
- `beforeSwap` reads the current tick and returns the dynamic LP fee override for the matching band.
- All thresholds are constants and there is no administrator.

## Project layout

- `src/TerraceStepFeeHook.sol` — hook implementation
- `test/TerraceStepFeeHook.t.sol` — unit tests covering each fee band on both sides of the reference tick
- `foundry.toml` — Foundry configuration

## Notes

This bundle is source and tests only. It does not deploy the hook or send any transaction.
