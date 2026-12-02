# MainspringBarrel Fuzz Harness

This project implements a Foundry fuzz test suite for the MainspringBarrel contract, a points model of turns held in a barrel.

## Property Summary

The fuzz harness checks the following invariants against random inputs:

- **I1**: `turnsStored <= capacityTurns` (turns never exceed capacity)
- **I2**: `tight() == (turnsStored >= minTurns)` (tightness matches threshold)
- **I3**: `totalWound - totalReleased == turnsStored` (ghost count consistency)
- **I4**: A full release leaves `turnsStored` at 0

Two dedicated fuzz tests are also included:

- **testFuzz_WindThenReleaseSame**: Wind and then release the same amount restores `turnsStored` to its previous value.
- **testFuzz_WindZeroAlwaysReverts**: Calling `wind(0)` always reverts with `ZeroTurns`.

## Planted Bug

One intentionally planted bug is `wind` ignoring `capacityTurns` and adding turns without checking whether the new total exceeds capacity. Invariant **I1** (`turnsStored <= capacityTurns`) catches any fuzz run that produces such an overflow. The shipped contract source includes the capacity guard, so `forge test -r 10000` passes on the clean code.

## Usage

```bash
forge test -r 10000
```

The high run count ensures the property holds across many random wind/release combinations.