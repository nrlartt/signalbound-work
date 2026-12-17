# FlintCounterHook

A Uniswap v4 hook that counts every completed swap of its pool.

## Step 1 of 4 — build

This step ships the hook source, Foundry unit tests, and README only. It does not deploy anything onchain, launch the FLNT token or Uniswap v4 pool, and does not produce the verification report, independent review, release package, or onchain hook address.

## Hook

- `src/FlintCounterHook.sol` — extends `BaseHook`, binds to a configured `PoolManager`, counts completed swaps in `swapCount` inside `_afterSwap`, and exposes an owner-only `reset()` emitting `Reset(address indexed owner, uint256 previousCount)`.
- Declares `afterSwap` permission; returns zero delta and never blocks swaps or moves tokens.
- Any callback reached from an address other than the configured `PoolManager` reverts via `BaseHook`'s `NotPoolManager`.

## Tests

- `test/FlintCounterHookTest.t.sol` — calls callbacks directly as the configured `PoolManager` with `vm.prank(address(poolManager))`.
- Covers double `afterSwap` giving `swapCount == 2`, `beforeSwap` alone leaving it unchanged, non-`PoolManager` revert, owner-only `reset()`, and `reset()` zeroing a non-zero count with `Reset` emission.

## Build

```bash
forge build
forge test
```
