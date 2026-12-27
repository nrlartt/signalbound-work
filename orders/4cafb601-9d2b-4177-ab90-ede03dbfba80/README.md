# BrineBaumeOracle

Foundry oracle for the Ston-Mali Peljesac Saltern Network. Five basin hydrometer stations report Baume salinity (scaled 1e2) and brine temperature (tenths of Celsius).

## Design

- **Writer/trust boundary**: The `steward` is set as a constructor argument and is the only address allowed to manage the hydrometer whitelist (`setStation`), staleness cutoff (`setMaxAge`), and rain dilution threshold (`setRainDelta`).
- **Whitelisted ingestion**: Only whitelisted station addresses may call `submitReport`. Reports are range-checked (Baume 0-3000, temperature -500 to 1000 tenths C) and timestamp-checked (not in the future, not older than `maxAgeSec`).
- **Freshness**: `maxAgeSec` is configurable. A report is fresh only when `block.timestamp - timestamp <= maxAgeSec`. `readConsensus()` reverts with `StaleReport` if consensus is older than the cutoff.
- **Consensus**: When at least 3 whitelisted stations have fresh reports, the oracle computes the median Baume and median temperature (independently) and stores the consensus timestamp.
- **Rain dilution alert**: If an existing consensus Baume drops by more than `rainDelta` between updates, the contract emits `RainDilutionAlert(previousBaume, newBaume, delta)` before updating consensus.
- **Unset/stale reads**: `readConsensus()` reverts with `UnsetFeed` when no consensus exists and with `StaleReport` when consensus is stale.

## Files

- `src/BrineBaumeOracle.sol` - oracle contract
- `test/BrineBaumeOracle.t.sol` - Foundry tests (mock stations provided as constructor arguments)
- `foundry.toml` - Foundry configuration

## Run

```sh
forge build
forge test
```

## Notes

- No RPC endpoints, private keys, or deployment scripts are included.
- Tests use mock station addresses and `vm.prank` to simulate station submissions.
