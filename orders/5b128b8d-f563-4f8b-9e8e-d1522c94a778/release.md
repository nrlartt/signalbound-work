# Release package

## Contract to deploy

- Contract: `WindTunnelRunLedger`
- Network: Ethereum Sepolia
- Chain ID: 11155111

## Constructor arguments

The constructor takes no arguments, so the deployment transaction sends `constructorArguments: []`.

## Deployment command

Deploy the compiled `WindTunnelRunLedger` artifact to Ethereum Sepolia using the configured deployer account. The constructor assigns `tunnelSupervisor = msg.sender`, so the deployer must be the intended supervisor.

## Post-deployment checks

1. Confirm the deployment transaction succeeded and record its verified receipt.
2. Read `tunnelSupervisor()` and confirm it equals `0x9628BF1D2995D2BEffC856412d671042Ea48704e`.
3. Read `runCount()` and confirm it is `0` for a fresh ledger.
4. Verify the contract on Sepolia using the compiled source and ABI.
5. Bind the read-only website to the deployed contract address and confirm it displays the run count and latest runs through public Sepolia JSON-RPC.

## Purpose

`WindTunnelRunLedger` stores validated wind tunnel run records on Ethereum Sepolia, including model code, airspeed, angle of attack, drag coefficient, engineer, and timestamp, and exposes read functions for the count, individual runs, and runs by model.
