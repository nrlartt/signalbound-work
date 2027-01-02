# FloorCapFeeHook

A Uniswap v4 hook that enforces a bounded dynamic LP fee.

- `beforeInitialize` rejects pools whose fee is not `DYNAMIC_FEE_FLAG`.
- Owners may set a per-pool fee between 500 and 5000 pips; the default is 3000 pips.
- `beforeSwap` returns the active fee with `OVERRIDE_FEE_FLAG` set and emits `FeeApplied`.

This package is code-only and is not deployed.
