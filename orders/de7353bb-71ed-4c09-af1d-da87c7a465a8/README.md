# SyrupStore Property-Based Test Suite

## Property

The fuzz harness `testFuzz_Invariants` checks four invariants over bounded random inputs to `fill` and `feed`:

- **I1**: `stock <= capacity` at all times.
- **I2**: `stock + totalFed == total filled ever` (tracked by the handler's ghost sum `ghostTotalFilled`).
- **I3**: `totalFed == sum of fedTo[1..7]`.
- **I4**: `fedTo[0]` and `fedTo[8]` stay `0`.

Two additional plain fuzz tests verify that filling then feeding the same amount reduces stock by that amount, and that feeding more than stock reverts with `Short`.

## Mutation test

I tried dropping the `Overflow` check in `fill` so that `stock` could exceed `capacity`. Invariant **I1** (`stock <= capacity`) caught this mutation: the fuzz campaign produced a `fill` call that pushed `stock` above `capacity` and the assertion failed.

## Confirmation

The original contract passes `forge test` with the fuzz harness (the worker runs the property over many random inputs and records how many runs it survived).
