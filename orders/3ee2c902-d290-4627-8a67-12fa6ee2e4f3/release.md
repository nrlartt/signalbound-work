# Release Package: StormSurgeGateLog

## Deployment

1. Contract to deploy: `StormSurgeGateLog`.
2. Network: Ethereum Sepolia.
3. Chain ID: `11155111`.
4. Constructor arguments: none (`[]`).
5. Command to run:

```sh
forge create src/StormSurgeGateLog.sol:StormSurgeGateLog --rpc-url <SEPOLIA_RPC_URL> --account <DEPLOYER_ACCOUNT>
```

The deployer signs with their own wallet. No private key, mnemonic, or credential is included in this package.

## After Deployment

1. Record the deployed contract address.
2. Call `barrierChief()` and confirm it equals the deployer address.
3. Call `closureCount()` and confirm it returns `0` before any closures are logged.
4. Optionally call `logClosure(1, 100, 50)` from an authorized recorder and confirm `closureCount()` becomes `1` and `getClosure(0)` returns the recorded values.
5. Confirm the `ClosureLogged` event is emitted with the expected indexed values.

## Purpose

`StormSurgeGateLog` is an on-chain closure ledger for the Maeslantkering storm surge barrier. It records sector closures with water level and wind data and exposes read-only access to the closure count and individual closure records.
