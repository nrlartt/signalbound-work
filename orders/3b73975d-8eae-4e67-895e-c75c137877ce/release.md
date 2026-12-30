# SunriseCooldownHook release

1. Contract to go live: `SunriseCooldownHook`.
2. Network: Ethereum Sepolia.
3. Constructor arguments: `poolManager` (`address`) = `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`.
4. Command to run: deploy `SunriseCooldownHook` with the constructor argument above using the service's configured deployer.
5. Checks after deployment: confirm the deployed address has the `beforeSwap` permission bits required by the hook, confirm the constructor-bound PoolManager is `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`, and confirm no owner, pause, or custom storage-changing functions are exposed.
6. Purpose: a deploy-only Uniswap v4 hook that allows at most one swap per pool and per original transaction sender in any 60-second period, reverting earlier attempts with `SwapCooldownActive`.
