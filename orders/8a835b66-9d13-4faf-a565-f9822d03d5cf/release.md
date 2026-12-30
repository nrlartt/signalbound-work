# Release: SpringTemperatureLog

1. Contract to go live: `SpringTemperatureLog` (`src/SpringTemperatureLog.sol`).
2. Network: Ethereum Sepolia (chain ID 11155111).
3. Constructor arguments: none. The constructor is parameterless, so `constructorArguments` is `[]`.
4. Command to run: `forge create src/SpringTemperatureLog.sol:SpringTemperatureLog` using the service's configured Sepolia RPC endpoint and deployer account. No private key, mnemonic, or credential is included in this release package.
5. Post-deployment checks:
   - `keeper()` equals the network deployer address.
   - `newestReading()` is `0`, `newestTimestamp()` is `0`, and `readingCount()` is `0` before any reading.
   - A `record(uint16)` call by the keeper succeeds, stores the reading and block timestamp, increments `readingCount`, and emits `ReadingAdded`.
   - A `record(uint16)` call by a non-keeper reverts with `NotKeeper`.
   - A reading greater than `1000` reverts with `ReadingTooHigh`.
   - ETH sent to the contract is rejected.
6. Purpose: a tiny Solidity 0.8.24 logbook of temperature readings in tenths of a degree Celsius. The keeper is the network deployer, not necessarily the payer of deployment gas.
