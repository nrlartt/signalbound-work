# LandingLimitHook release

## Contract
LandingLimitHook

## Network
Ethereum Sepolia (chain id 11155111)

## Constructor arguments
1. `_poolManager` (address): `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`

## PoolManager binding
The hook is bound to the Sepolia PoolManager at `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`.

## Permissions
The hook declares only `beforeSwap`.

## Deployment command
Deploy `LandingLimitHook` with constructor argument `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`. Because this is a Uniswap v4 hook, the deployment address must encode the hook permission bits; use the service's configured deployer and CREATE2 salt mining so the resulting address has the `beforeSwap` permission bit set.

## Post-deployment checks
- Confirm the deployed address has the `beforeSwap` permission bit set.
- Confirm the deployed bytecode matches the compiled `LandingLimitHook` artifact.
- Confirm the constructor-bound PoolManager is `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`.
- Confirm there is no owner or additional storage in the contract.

## Purpose
LandingLimitHook rejects swaps whose absolute `amountSpecified` exceeds the fixed `1000e18` limit, reverting with `AmountExceedsLimit`. It has no storage and no owner.
