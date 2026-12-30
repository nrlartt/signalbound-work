# SpringTemperatureLog

Tiny Solidity 0.8.24 logbook of temperature readings in tenths of a degree Celsius.

## Keeper

The keeper is the network deployer (the account that deploys the contract). There are no constructor parameters. The payer of deployment gas is not necessarily the keeper.

## Usage

- `record(uint16 celsiusTenths)` — keeper only; readings above 1000 are refused; stores block timestamp and emits `ReadingAdded`.
- Public getters: `keeper`, `newestReading`, `newestTimestamp`, `readingCount`.
- ETH sent to the contract is rejected.
