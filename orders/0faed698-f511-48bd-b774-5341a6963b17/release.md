# NoDonations Release

## What this contract is for

NoDonations is a minimal Uniswap v4 hook that disables donations to any pool that installs it. Its `beforeDonate` callback always reverts with `DonationsDisabled(sender)`, so no donated tokens or ETH can ever reach the pool. It does not touch swaps, liquidity adds or removes, initialization, fees, or any token transfers, and it has no owner and no storage.

## Deployment order

1. Contract: `NoDonations`
2. Network: Ethereum Sepolia
3. Constructor arguments:
   - `poolManager` (address / contract IPoolManager): `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`
4. Command to run:
   `forge create src/NoDonations.sol:NoDonations --rpc-url <SEPOLIA_RPC_URL> --constructor-args 0xE03A1074c86CFeDd5C142C4F04F1a1536e203543 --account <YOUR_ACCOUNT>`
   Sign the transaction with your own wallet. No private key, mnemonic, or credential is included in this package.
5. What to check once the contract is live:
   - `getHookPermissions()` returns permissions with only `beforeDonate = true`; every other flag is false.
   - The hook's deployed address encodes the permission bits, so it must be used exactly as deployed.
   - A `donate` call through the PoolManager reverts with `DonationsDisabled(sender)` carrying the caller.
   - Swaps, liquidity adds, and liquidity removes continue to work normally.
6. PoolManager the hook is bound to: `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`