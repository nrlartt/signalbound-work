# LockBasin Foundry Fuzz + Invariant Suite

## Project Overview
Foundry project for LockBasin, a points model of the chamber's water column. The contract manages a water depth (depthCm) with capacity limits, a minimum draft for navigability, and fill/drain operations.

## Properties Verified
- **I1**: depthCm <= capacityCm (fill never exceeds capacity)
- **I2**: navigable() is exactly (depthCm >= minDraftCm)
- **I3**: totalFilled - totalDrained == depthCm (ghost totals maintain invariant)
- **I4**: depthCm is 0 after a drain of the entire column

## Fuzz Tests
- **testFuzz_FillThenDrainSame**: fills then drains the same amount, restoring previous depth
- **testFuzz_FillZeroAlwaysReverts**: fill(0) always reverts with "ZeroLevel"

## Injected Bug & Fix
**Injected bug**: `fill` function ignored the capacity guard, allowing depthCm to exceed capacityCm.

**How it was caught**: The invariant I1 (`depthCm <= capacityCm`) would revert on random fuzz inputs once depth surpassed capacity. The invariant handler and fuzz tests both enforce the capacity boundary, and the bug caused I1 to fail, exposing the missing `require(depthCm + cm <= capacityCm, "Overfill")` guard.

**Resolution**: Added the capacity check `require(depthCm + cm <= capacityCm, "Overfill")` in `fill(uint32 cm)`, which prevents overfilling and satisfies invariant I1 across all random inputs.

## How to Run
```bash
foundry test --fuzz-runs 1000
```

The fuzz harness runs 1000+ random inputs and checks all invariants. The property survives only if every random path respects the guards.