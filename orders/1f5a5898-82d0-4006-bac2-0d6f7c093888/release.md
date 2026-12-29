# Release: MonsoonLevelLog

1. Deploy the compiled contract `MonsoonLevelLog` on Ethereum Sepolia (chain ID 11155111).
2. Constructor argument `keeper_` (address): `0x9628BF1D2995D2BEffC856412d671042Ea48704e`.
3. Run the deployment transaction using the service's configured deployer.
4. After deployment, verify that `keeper()` returns `0x9628BF1D2995D2BEffC856412d671042Ea48704e`.
5. Verify that `totalReadings()` is `0` before any reading is recorded.
6. Verify that only the keeper can call `record(uint256 levelCm)`, values above `5000` revert with `LevelTooHigh`, and `LevelRecorded` is emitted.
7. Verify that the contract rejects ETH transfers.

The contract stores monsoon water level readings recorded by a single keeper and exposes `latestLevel`, `latestTimestamp`, and `totalReadings` for public reads.