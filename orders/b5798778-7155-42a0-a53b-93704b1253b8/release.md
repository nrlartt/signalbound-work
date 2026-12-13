# SondeLog Release

## Deployment steps

1. Contract: `SondeLog` (compiled artifact `src/SondeLog.sol`).
2. Network: Ethereum Sepolia, chain ID 11155111.
3. Constructor arguments: none (`constructorArguments: []`).
4. Deployer: the verified order payer `0x9628BF1D2995D2BEffC856412d671042Ea48704e`, who becomes the permanent duty forecaster.
5. Command: run the Foundry deployment entry point `script/DeploySondeLog.s.sol:DeploySondeLog` against Ethereum Sepolia with the signer supplied through `SONDELOG_SIGNER`; broadcast only during the authorized deployment stage.
6. Post-deployment checks: confirm the creation receipt succeeded, the deployed address contains contract bytecode, `forecaster()` equals the payer, and `flightCount()`, `airborneCount()` and `highestFlight()` all return zero.

## What the contract is for

SondeLog logs radiosonde balloon flights from launch to burst on Ethereum Sepolia. Authorized launchers record flights with unique six-byte serials and balloon masses from 100 to 3000 grams; bursts record altitude from 1000 to 45000 metres and minimum temperature in tenths of a degree; flights can also be declared lost. Views expose flight records, airborne count, highest burst flight and per-launcher histories.