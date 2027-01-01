# StreamVesting

Linear ETH streaming vesting contract with a Foundry fuzz and invariant harness.

## Contract

`StreamVesting.sol` locks ETH at deployment and releases it linearly to a beneficiary from `start` over `duration`.
- `vestedAmount(timestamp)`: linearly vested amount at a timestamp.
- `claim()`: transfers newly vested ETH to the beneficiary.
- `remaining()`: unclaimed allocation (`totalAllocation - claimed`).

## Properties Tested

1. **Conservation**: `claimed + remaining == totalAllocation` holds across partial claims and random warp sequences.
2. **Monotonicity**: `vestedAmount(t)` is non-decreasing in `t` (for any `t1 <= t2`, vested at `t1` is <= vested at `t2`).
3. **Boundaries**: `vestedAmount(t) == 0` for `t <= start`, and `vestedAmount(t) == totalAllocation` for `t >= start + duration`.
4. **No extra transfer on repeated claims**: a second `claim()` at the same timestamp reverts with `NothingToClaim()` and transfers no additional ETH.

## Fuzz Bounds

- `start`: `1..1_000_000`
- `duration`: `1..1_000_000`
- `totalAllocation`: `1 wei..1000 ether`
- timestamps (`t1`, `t2`, `warpTime`): bounded within `0..start + duration + 1_000_000` (and claim tests constrain to times where vested > 0 to exercise real partial claims)

## Harness

- `test/StreamVestingFuzz.t.sol` contains property-based fuzz tests (`testFuzz_*`) for random durations, start times, warp timestamps, and partial claims.
- It also includes an invariant test (`StreamVestingInvariantTest`) with a handler that randomly warps time and performs beneficiary claims, asserting conservation and `claimed <= vestedAmount(block.timestamp)`.

## Limitations / what this does not prove

- **No reentrancy proof**: the suite does not prove absence of reentrancy vulnerabilities or unsafe cross-contract interactions; fuzz/invariant actors are EOAs or simple handlers, not reentrant contracts.
- **No gas guarantees**: the suite does not prove gas bounds, gas efficiency, or resistance to gas-griefing.
- **No adversarial beneficiary completeness**: the suite does not prove correctness under all adversarial beneficiary behaviors. A beneficiary contract that rejects ETH causes `claim()` to revert with `TransferFailed()` (demonstrated by a fuzz test), which can block withdrawals until the beneficiary behavior changes; other adversarial receiver behaviors are not exhaustively explored.
- **No timestamp adversary model**: the suite does not model miner/validator timestamp manipulation beyond EVM `block.timestamp` semantics.
- **Bounded domain only**: properties are checked within the stated fuzz bounds and do not prove behavior for extreme values outside those bounds or for every possible deployment configuration.

Run with:

```bash
forge test
```
