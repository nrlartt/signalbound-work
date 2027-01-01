# BeaconRateOracle

A Solidity 0.8.24 Foundry oracle project.

## Components

- `RateFeed`: stores latest uint256 rate (18 decimals), updatedAt, roundId, configurable maxAge (60..86400s).
- `RateWriter`: authorized reporters publish updates with non-zero and max 30% single-update deviation guards.
- `RateReader`: library exposing readFreshRate() that reverts with StaleRate(updatedAt, maxAge) when stale.

## Build & Test

```
forge build
forge test
```
