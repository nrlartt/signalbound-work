# BurstGuardFeeHook Release Package

## Contract
BurstGuardFeeHook

## Network
Ethereum Sepolia (chain ID 11155111)

## Purpose
BurstGuardFeeHook is a Uniswap v4 hook that rejects pools without the dynamic fee flag during initialization. It tracks the last swap timestamp per pool and applies a 5000 pip (0.50%) dynamic LP fee when a swap occurs within 12 seconds of the previous swap for that pool, otherwise applying a 2000 pip (0.20%) base fee. Both fees are strictly at or below 10000 pips. It updates lastSwapTimestamp and emits BurstFeeApplied on each swap.

## Deployment Order
1. Deploy BurstGuardFeeHook to Ethereum Sepolia.
2. Bind the hook to the verified Sepolia PoolManager by passing that address to the constructor.
3. Verify the deployed hook address carries the required permission bits for beforeInitialize and beforeSwap.
4. Use the deployed hook address when creating a Uniswap v4 pool that has the dynamic fee flag enabled.

## Constructor Arguments
- `_poolManager` (address): 0xE03A1074c86CFeDd5C142C4F04F1a1536e203543

## Command To Run
Deploy using the project's Foundry deployment workflow with the constructor argument above. The service's configured deployer sends the deployment transaction.

## Post-Deployment Checks
- Confirm the deployed contract is BurstGuardFeeHook.
- Confirm the hook is bound to PoolManager 0xE03A1074c86CFeDd5C142C4F04F1a1536e203543.
- Confirm the hook address has beforeInitialize and beforeSwap permission bits enabled.
- Confirm the hook rejects pools without the dynamic fee flag.
- Confirm calm swaps return 2000 pips and burst swaps within 12 seconds return 5000 pips.

## Notes
This release package contains no private key, mnemonic, or credential. It does not claim that the contract is already deployed.