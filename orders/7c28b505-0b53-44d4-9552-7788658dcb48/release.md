# BrineWellLeaseRegistry release

## Deployment order

1. Compile the Foundry project with Solidity 0.8.24.
2. Deploy the compiled contract `BrineWellLeaseRegistry` to Ethereum Sepolia (chain ID 11155111).
3. The constructor takes no arguments, so `constructorArguments` is an empty list.
4. The deployer account becomes the contract owner because the constructor sets `owner = msg.sender`.
5. Record the deployed Sepolia address and transaction hash in the project README after the deployment receipt is verified.

## Contract

- Name: `BrineWellLeaseRegistry`
- Network: Ethereum Sepolia
- Chain ID: 11155111
- Constructor arguments: none
- Constructor argument types: none

## Command to run

```bash
forge script script/DeployBrineWellLeaseRegistry.s.sol --rpc-url <sepolia-rpc-url> --broadcast
```

## Post-deployment checks

- Confirm the deployment transaction succeeded on Sepolia.
- Confirm the deployed bytecode matches the compiled `BrineWellLeaseRegistry` artifact.
- Call `owner()` and verify it equals the deployer address.
- Register a test well and verify `WellRegistered` is emitted.
- Issue a lease and verify `LeaseStarted` is emitted.
- Attempt an overlapping lease and verify it reverts with `LeaseOverlap`.
- Release a lease early and verify `LeaseEnded` is emitted.
- Log a sample during an active lease window and verify `SampleLogged` is emitted.

## Purpose

`BrineWellLeaseRegistry` registers numbered brine-sampling wells with GPS coordinates scaled to 1e6, issues time-bounded sampling leases to research teams, prevents overlapping active leases on the same well, allows early lease release, and emits lease-start, lease-end, and sample-logged events.