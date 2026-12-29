# ShaftDepthOracle

A source-only Solidity 0.8.24 Foundry oracle that tracks water depth in centimetres in a stepwell shaft.

## Trust boundary

- **Writers:** Only the three reporter addresses set in the constructor may submit readings. Each reporter may submit one reading per round; duplicate submissions revert.
- **Admin:** The constructor-set administrator may cancel any unfinished round, including a round with zero submissions. Cancelling advances to a fresh round.
- **Freshness:** `getFresh()` reverts with `Stale()` if no value has ever been finalized or if the latest finalized value is older than one day (`block.timestamp - latestTimestamp > 1 days`). Readers that require a live value must use `getFresh()`; `getLatest()` exposes the raw last value and timestamp without a freshness guard.
- **Finalization:** When the second reading arrives, if the two readings differ by at most 20 cm the round finalizes at their average, rounded down. If they differ by more, the round waits for a third reading and finalizes at the median of the three.

## Project layout

- `foundry.toml` - Foundry configuration (Solidity 0.8.24).
- `src/ShaftDepthOracle.sol` - Oracle contract.
- `test/ShaftDepthOracle.t.sol` - Foundry tests covering both finalization paths, duplicate submissions, staleness, unset feed, unauthorized access, and round cancellation.
- `README.md` - This file.

## Interface

- `constructor(address admin_, address[3] memory reporters_)`
- `submit(uint256 depth)` - Reporter-only submission for the current round.
- `cancelRound()` - Admin-only cancellation of the current unfinished round.
- `getLatest() returns (uint256 depth, uint256 timestamp)` - Latest finalized value and timestamp.
- `getFresh() returns (uint256 depth)` - Latest finalized value; reverts when unset or stale (> 1 day).

## Build and test

```sh
forge build
forge test
```

## Notes

- Source-only delivery: no RPC endpoints, no private keys, no deployment scripts.
- The reporter/writer addresses are constructor arguments; tests supply mock addresses.
