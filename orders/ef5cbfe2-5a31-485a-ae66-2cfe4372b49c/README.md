# CoastalDewpointOracle

Foundry Solidity oracle for the Alto Patache Camanchaca Fog-Harvesting Network. It aggregates relative humidity (basis points, 0..10000) and liquid-water-content (mg/m3) reports from 7 ridge hygrometers along the Atacama coastal escarpment.

## Trust boundary

- **Writer/admin (constructor argument):** the only account that may add/remove authorized sensors and update `maxAgeSeconds` / `anomalyThresholdBps`. The writer is supplied at deployment time and is immutable.
- **Authorized sensors only:** `submit()` reverts unless `msg.sender` is in the authorized registry. Submissions are bounds-checked (humidity 0..10000 bps) and timestamp-checked (no future timestamps, no stale timestamps).
- **Stale-value rule:** a reading is fresh only when `block.timestamp - timestamp <= maxAgeSeconds`. `submit()` rejects stale timestamps. `consensus()` ignores stale readings and reverts with `InsufficientFreshSensors` when fewer than 5 fresh readings are available, so readers never consume a stale/partial aggregate.
- **Writer/sensor liveness:** if sensors stop reporting or the feed is unset/removed, fresh count falls below 5 and `consensus()` refuses to return a value.

## Consensus

When at least 5 fresh authorized readings exist, `consensus()` computes a trimmed mean: it drops the single highest and single lowest humidity readings (one each) and averages the remaining readings for both humidity (bps) and LWC (mg/m3). If the humidity spread (`max - min`) exceeds `anomalyThresholdBps`, it emits `DewpointAnomaly(spreadBps, thresholdBps, minHumidityBps, maxHumidityBps)` before returning the aggregate.

## Project layout

- `src/CoastalDewpointOracle.sol` - oracle contract
- `test/CoastalDewpointOracle.t.sol` - Foundry tests (happy path, stale submission, stale read refusal, unauthorized write, unset feed, bounds, anomaly)
- `foundry.toml` - Foundry config

## Run

```sh
forge build
forge test
```

## Notes

This delivery is source-only: no RPC endpoint, no private key, no deployment. The writer is passed as a constructor argument; tests use a mock writer address via `makeAddr`.
