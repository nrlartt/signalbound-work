# Release Package: SluiceTideController

## Contract to deploy

- Contract: `SluiceTideController`
- Source: `src/SluiceTideController.sol`

## Network

- Network: Ethereum Sepolia
- Chain ID: 11155111

## Constructor arguments

1. `initialSalinityMinimumTenths` (`uint256`): `300`

The payer signs the deployment with their own wallet and becomes the initial owner because the constructor assigns `owner = msg.sender`.

## Command to run

```sh
forge script script/DeploySluiceTideController.s.sol:DeploySluiceTideController --rpc-url <SEPOLIA_RPC_URL> --broadcast
```

No private key, mnemonic, RPC credential, or other secret is included in this package.

## Post-deployment checks

- `owner()` equals `0x9628BF1D2995D2BEffC856412d671042Ea48704e`.
- `salinityMinimumTenths()` equals `300`.
- `stormSurgeActive()` is `false`.
- Each gate's `gateOpen` value is `false` before any cycle.
- `getGateStatus(Gate.NorthChannel)`, `getGateStatus(Gate.MainLagoon)`, and `getGateStatus(Gate.SouthWeir)` return the expected initial state.
- Record the verified deployed address and broadcast transaction hash after the script broadcasts successfully.

## Purpose

`SluiceTideController` coordinates the NorthChannel, MainLagoon, and SouthWeir tidal intake gates for the Ston-Mali Peljesac Adriatic Salt-Pan Saltern Network. It enforces high-tide salinity minimums in tenths of Baume degrees, locks all gates closed during storm-surge rain alerts to prevent brine dilution, and emits verifiable `GateCycled` events.
