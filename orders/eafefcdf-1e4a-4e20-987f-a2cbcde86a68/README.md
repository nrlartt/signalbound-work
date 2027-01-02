# TideIndexOracle

A Solidity 0.8.24 Foundry oracle project.

## Components
- `IndexFeed`: storage contract holding latest uint256 value (18 decimals), updatedAt timestamp, roundId, maxAge heartbeat (60s..86400s).
- `IndexWriter`: authorized writer allowing whitelisted reporters to submit readings with non-zero and max 25% single-step deviation bounds.
- `IndexReader`: library exposing getLatestFreshValue() that reverts with StaleReading(updatedAt, maxAge) when stale.

## Build & Test
```
forge build
forge test
```
