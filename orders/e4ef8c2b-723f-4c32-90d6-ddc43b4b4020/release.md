# Release Package: SalternEpochLimitHook

Deploy `SalternEpochLimitHook` on Ethereum Sepolia (chain ID 11155111).

1. Contract to deploy: `SalternEpochLimitHook`.
2. Network: Ethereum Sepolia, chain ID 11155111.
3. PoolManager the hook is bound to: `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`.
4. Constructor arguments, in order:
   - `_poolManager`: address, `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`
   - `_epochLengthBlocks`: uint256, `10`
   - `_maxSwapsPerEpoch`: uint256, `2`
5. Command to run: `forge script script/DeploySalternEpochLimitHook.s.sol --rpc-url <SEPOLIA_RPC_URL> --broadcast`
6. After deployment, verify the contract address, deployment transaction hash, constructor arguments, PoolManager binding, and that `getHookPermissions()` declares `beforeSwap = true`.
7. Purpose: enforce a maximum number of swaps per pool within each fixed-length block epoch, resetting the counter automatically when `block.number / epochLengthBlocks` advances and reverting excess trades with `EpochSwapCapReached`.

Because this is a Uniswap v4 hook, its permission bits live in its address. It cannot be deployed to an arbitrary address; the deployment must use the hook address mining/salt process required by Uniswap v4.

The customer signs the deployment with their own wallet. No private key, mnemonic, or credential is included here, and this package does not claim the contract is already deployed.