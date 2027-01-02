# CapSpreadFeeHook

A Uniswap v4 hook (Foundry project) implementing `beforeInitialize` and `beforeSwap` with a dynamic LP fee override.

## Behavior
- **Owner**: the deployer can configure `globalBaseFee` within safe bounds `[500, 5000]` pips (default `2500` = 0.25%) via `setBaseFee(uint24)`.
- **beforeInitialize**: rejects pools that do not use a dynamic fee and records the pool, storing its base fee.
- **beforeSwap**: returns the configured base fee plus a `1000`-pip surcharge when `abs(amountSpecified) > 5e18`, clamped to `<= 10000` pips, and emits `DynamicFeeQuoted(poolId, fee)` (fee includes the v4 override flag).

## Layout
- `src/CapSpreadFeeHook.sol` — the hook, extending `BaseHook` and overriding the internal callbacks.
- `test/CapSpreadFeeHook.t.sol` — Foundry tests covering initialization checks, owner fee updates, out-of-bounds reverts, small vs large swap fee tiers, and unauthorized caller reverts.
- `foundry.toml` — Foundry config (solc 0.8.24).

## Notes
- Built against the pinned `@uniswap/v4-core` / `@uniswap/v4-periphery` interfaces. Tests prank the PoolManager to invoke the hook callbacks.
- This step delivers source and tests only; it does not deploy on Ethereum Sepolia and does not include findings/review/release artifacts.
