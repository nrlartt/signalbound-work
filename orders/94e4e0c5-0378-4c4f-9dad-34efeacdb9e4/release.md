# CapSpreadFeeHook release package

## Contract
CapSpreadFeeHook

## Network
Ethereum Sepolia (chain id 11155111)

## PoolManager binding
The hook is bound to the verified Sepolia PoolManager:
0xE03A1074c86CFeDd5C142C4F04F1a1536e203543

## Constructor arguments
1. `_poolManager` (address / contract IPoolManager): 0xE03A1074c86CFeDd5C142C4F04F1a1536e203543

## Deployment command
Deploy CapSpreadFeeHook with the constructor argument above. Because this is a Uniswap v4 hook, its address must encode the permission bits declared by getHookPermissions(); mine or select a deployment address whose low bits enable beforeInitialize and beforeSwap before sending the deployment transaction.

## Checks after deployment
- Confirm the deployed hook address has beforeInitialize and beforeSwap permission bits enabled.
- Confirm the hook is bound to PoolManager 0xE03A1074c86CFeDd5C142C4F04F1a1536e203543.
- Confirm owner is the deployer, 0x9628BF1D2995D2BEffC856412d671042Ea48704e.
- Confirm default globalBaseFee is 2500 pips.
- Confirm setBaseFee accepts only values from 500 through 5000 pips.
- Confirm beforeInitialize rejects non-dynamic-fee pools and records dynamic-fee pools.
- Confirm beforeSwap returns the configured base fee, adds 1000 pips when abs(amountSpecified) > 5e18, clamps to at most 10000 pips, and emits DynamicFeeQuoted.

## Purpose
CapSpreadFeeHook is a Uniswap v4 hook implementing beforeInitialize and beforeSwap with dynamic LP fee override. It lets the owner configure a pool base fee within safe bounds and quotes a higher fee for large swaps.