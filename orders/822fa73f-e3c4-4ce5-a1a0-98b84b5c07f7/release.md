# SiphonFloodGate Release (Ethereum Sepolia)

## What this contract is for
SiphonFloodGate coordinates flood-closure interlocks for the Postojna-Skocjan Dinaric Karst Hydrography Reserve across three subterranean walkways (LowerGallery, RiverBridge, SiphonOverlook). It lets the designated operator for each walkway set stage/turbidity thresholds, report conditions, automatically trip and record flood-closure locks when reported karst water stage exceeds the millimeter threshold or turbidity exceeds the NTU ceiling, and clear locks when safe. It emits verifiable safety-interlock events.

## Deployment (in order)
1. **Contract to deploy (exact compiled artifact):** `SiphonFloodGate` (Solidity 0.8.24, Foundry-compiled artifact as verified in prior steps; bytecode sha256 9ea2da589a44… as recorded).
2. **Network:** Ethereum Sepolia, chain ID 11155111.
3. **Constructor arguments (exact order, ABI-ready):**
   - `operators_` (`address[3]`) = `["0x9628BF1D2995D2BEffC856412d671042Ea48704e", "0x9628BF1D2995D2BEffC856412d671042Ea48704e", "0x9628BF1D2995D2BEffC856412d671042Ea48704e"]` (index 0 = LowerGallery operator, index 1 = RiverBridge operator, index 2 = SiphonOverlook operator).
   - Note: The brief did not specify operator addresses. The verified order payer address is used for all three slots as the only verified concrete address available. These are the final values to be sent in the deployment transaction unless the brief is amended with different public operator addresses before broadcast.
4. **Command to run (service/deployer executes the deployment transaction with the arguments above):**
   - `forge create --rpc-url $SEPOLIA_RPC_URL --private-key $DEPLOYER_PRIVATE_KEY --broadcast src/SiphonFloodGate.sol:SiphonFloodGate --constructor-args "[0x9628BF1D2995D2BEffC856412d671042Ea48704e,0x9628BF1D2995D2BEffC856412d671042Ea48704e,0x9628BF1D2995D2BEffC856412d671042Ea48704e]"`
   - The service deploys only this compiled artifact and records its verified receipt. No private key or credential is stored in this package.
5. **What to check once the contract is there:**
   - Record the deployed contract address and the deployment transaction hash on Ethereum Sepolia (chain ID 11155111).
   - Confirm `operators(0)`, `operators(1)`, `operators(2)` return the deployed `operators_` values.
   - Confirm default `stageThresholdMm(i) == 1000` and `turbidityCeilingNtu(i) == 50` and `floodLocked(i) == false` for i = 0,1,2.
   - As the designated operator for a walkway, call `setThresholds` and confirm `ThresholdsUpdated` is emitted and values are stored.
   - As the designated operator, call `reportConditions` with stage above threshold and/or turbidity above ceiling; confirm `FloodLockSet(true)` (when newly locked) and `SafetyInterlockTripped` are emitted and `floodLocked` becomes true.
   - Confirm a non-operator call to `reportConditions`/`setThresholds`/`clearFloodLock` reverts with `NotOperator`.
   - As the designated operator, call `clearFloodLock` and confirm `FloodLockSet(false)` and `floodLocked` becomes false.
   - Update README.md with the live Sepolia deployed contract address and transaction hash after verified deployment.

## Status
This release package does not claim the contract is already deployed. No live Sepolia contract address or transaction hash is recorded here. Deployment and onchain verification remain to be performed by the deployment service/operator using the final constructor arguments above.
