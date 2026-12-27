# Release Package: CryoWindowCooldownHook

Deploy `CryoWindowCooldownHook` to Ethereum Sepolia (chain ID 11155111).

1. Contract to deploy: `CryoWindowCooldownHook`.
2. Network: Ethereum Sepolia.
3. Chain ID: 11155111.
4. Constructor arguments, in order:
   - `_poolManager` (`address`): `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`
   - `_steward` (`address`): `0x9628BF1D2995D2BEffC856412d671042Ea48704e`
   - `_minCooldownBlocks` (`uint256`): `2`
5. PoolManager bound to the hook: `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`.
6. Command to run: `POOL_MANAGER=0xE03A1074c86CFeDd5C142C4F04F1a1536e203543 STEWARD=0x9628BF1D2995D2BEffC856412d671042Ea48704e MIN_COOLDOWN_BLOCKS=2 forge script script/DeployCryoWindowCooldownHook.s.sol --rpc-url $SEPOLIA_RPC_URL --broadcast`
7. After deployment, check that the deployed address has the `beforeSwap` permission bit set, that `steward()` returns `0x9628BF1D2995D2BEffC856412d671042Ea48704e`, and that `minCooldownBlocks()` returns `2`.
8. Purpose: enforce a configurable minimum block cooldown per swap origin per PoolId inside `beforeSwap`, record `lastSwapBlock[poolId][sender]`, revert premature repeat swaps with `SwapCooldownActive`, and let the steward adjust `minCooldownBlocks` within safe bounds.
