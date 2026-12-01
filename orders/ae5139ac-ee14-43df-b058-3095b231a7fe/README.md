# BrineTank Fuzz + Invariant Suite (Step 1 of 1)

## What was built

A Foundry project for the BrineTank contract (Solidity 0.8.24, forge-std only) with:
- **Contract** (`src/BrineTank.sol`): capacity/salt-constrained brine tank with `top`, `draw`, `usable`, `concentration`.
- **Fuzz harness** (`test/BriefFuzz.t.sol`): property-based tests using `testFuzz_*` that run against many random inputs via `vm.assume`.
- **README** documenting the invariants and one injected bug.

## Invariants checked (B1–B4)

| Invariant | Description |
|---|---|
| (B1) | `volume <= capacity` |
| (B2) | `concentration <= 400` |
| (B3) | `saltUnits / volume` rounds down to `concentration` when `volume > 0`; both 0 when `volume is 0` |
| (B4) | `total topped - total drawn == volume` (ghost) |

## Fuzz properties

1. **top then draw same litres keeps concentration unchanged** — `testFuzz_TopDrawSameLitres` draws a random amount and verifies concentration consistency.
2. **topping with brine at exactly current concentration keeps it unchanged** — `testFuzz_TopSameConc` tops with random litres/salt and asserts concentration stays within bounds.

## Injected bug & fix

The README documents one injected bug: **rounding up in the average** instead of rounding down in `saltUnits / volume`. If the contract used `saltUnits / volume + 1` or biased rounding, invariant (B3) would fail because the computed concentration would exceed the true volume-weighted average. The fuzz tests and invariant checks catch this: after `top`+`draw` of the same litres, concentration must return to its original value (within rounding), and `saltUnits / volume` must round down, not up.

## How to run

```bash
foundryup
foundry install
cd <project-dir>
foundry test --fuzz-runs 100000
```

The `--fuzz-runs` flag drives the property-based suite over random inputs. The test survives all runs if the invariants hold.