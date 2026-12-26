# FogSeasonCapHook Release

Deploy `FogSeasonCapHook` to Ethereum Sepolia (chain ID 11155111).

1. Contract to go live: `FogSeasonCapHook`.
2. Network: Ethereum Sepolia, chain ID 11155111.
3. Constructor arguments:
   - `_poolManager` (`address`): `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`
   - `_steward` (`address`): `0x9628BF1D2995D2BEffC856412d671042Ea48704e`
4. Command to run: `forge script script/DeployFogSeasonCapHook.s.sol --rpc-url $SEPOLIA_RPC_URL --broadcast`, with `POOL_MANAGER=0xE03A1074c86CFeDd5C142C4F04F1a1536e203543` and `STEWARD=0x9628BF1D2995D2BEffC856412d671042Ea48704e` set in the environment.
5. What to check once the contract is there: the deployed address must encode the hook permission bits for `beforeSwap`; the hook must be bound to PoolManager `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`; `steward()` must equal `0x9628BF1D2995D2BEffC856412d671042Ea48704e`; and `getHookPermissions()` must report only `beforeSwap` as true.
6. What the contract is for: it enforces a rolling per-block cumulative swap volume ceiling per PoolId for Alto Patache water-credit liquidity pools, tracking absolute `amountSpecified`, resetting automatically on a new block, reverting with `BlockVolumeCapExceeded` when exceeded, and allowing the steward to tune `maxBlockVolume` within hard safety bounds.
