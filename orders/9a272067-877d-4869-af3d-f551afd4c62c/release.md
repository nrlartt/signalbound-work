# Release Package: FloatProfileRegistry

## Deployment

1. Contract to go live: `FloatProfileRegistry` (`src/FloatProfileRegistry.sol`).
2. Network: Ethereum Sepolia.
3. Chain ID: `11155111`.
4. Constructor arguments: none (`[]`).
5. Command to run: deploy the compiled `FloatProfileRegistry` artifact with no constructor arguments using the service's configured Sepolia deployer.
6. The deploying account becomes `floatCoordinator` because the constructor sets `floatCoordinator = msg.sender`.

## Checks after deployment

1. Confirm the deployed contract address and transaction receipt are recorded.
2. Call `floatCoordinator()` and confirm it equals the deployer address.
3. Authorize at least one operator with `authorizeOperator(address)`.
4. Submit a valid profile and confirm `ProfileSubmitted` is emitted with the expected global index, float ID, cycle, pressure, temperature, salinity, and submitter.
5. Read the profile by global index with `getProfile(uint256)`.
6. Read the latest profile for the float with `latestProfile(uint32)`.
7. Confirm `profileCount()`, `profileCountByFloat(uint32)`, and cycle ordering behave as tested.
8. Confirm unauthorized accounts cannot submit profiles or manage operators.

## Purpose

`FloatProfileRegistry` archives selected Argo float profile summaries on-chain, including float identifier, cycle number, pressure, temperature, and salinity, with validation, per-float cycle ordering, operator permissions, and latest-profile reads.
