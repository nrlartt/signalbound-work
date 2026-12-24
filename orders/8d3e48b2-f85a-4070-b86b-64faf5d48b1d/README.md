# AzimuthCapHook

Uniswap v4 hook that caps cumulative swap volume per epoch per pool for Chajnantor Submillimeter Array funding pools.

## Files

- `foundry.toml` — Foundry configuration
- `src/AzimuthCapHook.sol` — Hook source
- `test/AzimuthCapHookTest.t.sol` — Foundry tests

## Test instructions

Run the test suite with:

```bash
forge test
```

Tests cover in-cap accumulation across multiple swaps, exact-cap acceptance, over-cap revert, and automatic reset after warping into the next epoch.
