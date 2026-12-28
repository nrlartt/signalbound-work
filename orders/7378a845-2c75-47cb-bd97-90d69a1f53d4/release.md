# Release Package

## Contract going live
- Contract: `OrreryCalibrationRegistry`
- Source: `src/OrreryCalibrationRegistry.sol`
- Network: Ethereum Sepolia
- Chain ID: `11155111`

## Constructor arguments
- None. The constructor takes no arguments.
- `constructorArguments`: `[]`

## Deployment command
The service's configured deployer executes the deployment transaction for the compiled `OrreryCalibrationRegistry` artifact on Ethereum Sepolia. No private key, mnemonic, or credential is included in this release package.

## Checks after deployment
- `chiefConservator` equals the deployer address.
- `calibrationCount()` returns `0` for the empty registry.
- `latestForPlanet(planetId)` returns `0` for every planet before any calibration is recorded.
- `getCalibration(0)` reverts with `CalibrationNotFound(0)`.
- A valid `recordCalibration` call stores `msg.sender` and the current timestamp and emits `CalibrationRecorded`.

## Purpose
OrreryCalibrationRegistry provides a trustworthy on-chain history of orrery calibration sessions, including validation, per-planet latest-session lookup, and event emission.
