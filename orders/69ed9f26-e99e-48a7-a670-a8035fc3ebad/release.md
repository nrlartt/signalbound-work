# MuonVetoTelemetry Release Package

1. Contract to deploy: `MuonVetoTelemetry`
2. Network: Sepolia testnet
3. Chain ID: 11155111
4. Constructor arguments:
   - `_steward` (`address`): `0x9628BF1D2995D2BEffC856412d671042Ea48704e`
5. Run the Foundry deployment command with the customer's own wallet, for example:
   `forge create src/MuonVetoTelemetry.sol:MuonVetoTelemetry --rpc-url <SEPOLIA_RPC_URL> --constructor-args 0x9628BF1D2995D2BEffC856412d671042Ea48704e --private-key <CUSTOMER_PRIVATE_KEY>`
   The customer supplies and controls the private key; no key is included here.
6. After deployment, check that:
   - `steward()` returns `0x9628BF1D2995D2BEffC856412d671042Ea48704e`.
   - `quadrantCount()` returns `0` before any updates.
   - A steward call to `updateQuadrant` stores the expected quadrant fields and emits `QuadrantUpdated`.
   - A non-steward call to `updateQuadrant` reverts with `NotSteward`.
   - A rate above the spike threshold emits `FluxSpike`.
7. Purpose: record numbered outer-water-tank Cherenkov quadrant telemetry, including muon rate, resistivity, hit total, armed-gate state, and timestamp, with steward-controlled updates.
