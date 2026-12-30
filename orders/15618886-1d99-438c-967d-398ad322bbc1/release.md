# CloudChamberLog Sepolia Release

1. Deploy contract `CloudChamberLog` to Ethereum Sepolia (chain ID 11155111).
2. Constructor arguments: none (`[]`).
3. The deployment transaction sender becomes `labSupervisor`; use the verified order payer `0x9628BF1D2995D2BEffC856412d671042Ea48704e` as the deployer.
4. After deployment, verify `labSupervisor()` returns `0x9628BF1D2995D2BEffC856412d671042Ea48704e`.
5. Verify `totalObservations()` returns `0`.
6. Verify `countsByParticleType()` returns `[0, 0, 0, 0]`.
7. Authorize at least one demonstrator with `authorizeDemonstrator(address)` before recording observations.
8. Record a test observation and verify `getObservation`, `sessionObservationCount`, and `countsByParticleType` reflect it.
9. Verify only the lab supervisor can call `markMisidentification(uint256)`.

The contract is not claimed to be deployed by this package; the service performs the deployment and records the verified receipt.