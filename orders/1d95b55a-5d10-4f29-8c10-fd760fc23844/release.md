# OasisCisternGate Release

## Contract to deploy

- Contract: `OasisCisternGate`
- Network: Ethereum Sepolia
- Chain ID: 11155111

## Constructor arguments

1. `initialMinimumBufferLiters` (`uint256`): `1000`

## Deployment command

Run the Foundry deployment script against Sepolia using the customer's own wallet and RPC endpoint:

```sh
forge script script/DeployOasisCisternGate.s.sol --rpc-url "$SEPOLIA_RPC_URL" --broadcast
```

No private key, mnemonic, or credential is included in this package.

## Post-deployment checks

After the transaction is confirmed, verify:

- The deployed contract has bytecode at its address.
- `owner()` returns the deployer address `0x9628BF1D2995D2BEffC856412d671042Ea48704e`.
- `minimumBufferLiters()` returns `1000`.
- `reserveLiters()` returns `0`.
- `epoch()` returns `0`.
- `droughtLocked()` returns `false`.
- The contract is not a Uniswap v4 hook and has no hook permission bits to validate.

## Purpose

OasisCisternGate manages terraced desert cistern sluice quotas across the Ridge, MidTerrace, and ValleyGrove elevation bands, enforces per-epoch irrigation caps, activates an emergency drought lock when reserve liters fall below the minimum buffer, and emits verifiable water-release receipt events for authorized drawdowns.
