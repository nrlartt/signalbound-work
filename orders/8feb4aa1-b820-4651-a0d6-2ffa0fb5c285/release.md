# RehearsalHours Release

## What this contract is for

RehearsalHours is a Uniswap v4 hook that only lets swaps happen during a daily UTC window. It is bound to a Uniswap v4 PoolManager and declares `beforeSwap` as its only enabled permission. When the PoolManager calls `beforeSwap`, the hook computes `hour = (block.timestamp / 3600) % 24` and reverts `OutsideHours(uint8 hour, uint8 openHour, uint8 closeHour)` unless the hour falls inside the configured `[openHour, closeHour)` window, with wrap-around past midnight supported (for example 22 to 6). Liquidity operations (add, remove, initialize, donate) are never blocked because those permission flags are false.

## Deployment order

1. Contract that goes live: `RehearsalHours`.
2. Network: Ethereum Sepolia.
3. PoolManager the hook is bound to: `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`.
4. Constructor arguments, in order:
   - `manager` (address / contract IPoolManager): `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`
   - `_openHour` (uint8): `9`
   - `_closeHour` (uint8): `17`
5. Command to run (from the Foundry project root, using your own wallet; no private key is stored here):

   ```bash
   forge script script/DeployRehearsalHours.s.sol --rpc-url $SEPOLIA_RPC_URL --broadcast
   ```

   The deployment script must pass the constructor arguments above in the exact order shown. The customer signs the transaction with their own wallet.

6. What to check once the contract is onchain:
   - The transaction was mined on Sepolia and the contract address is recorded.
   - `getHookPermissions()` returns `beforeSwap = true` and every other permission flag `false`.
   - The hook address carries the `beforeSwap` flag required by Uniswap v4 (hook permissions are encoded in the hook address).
   - `openHour()` returns `9` and `closeHour()` returns `17`.
   - Swaps attempted through the PoolManager during 09:00–16:59 UTC succeed; swaps at 17:00 UTC or 08:59 UTC revert with `OutsideHours`.
   - Liquidity operations (initialize, add liquidity, remove liquidity, donate) are not blocked by the hook.

## Important

Nothing in this package contains a private key, mnemonic, or credential. The customer signs the deployment with their own wallet. This document does not claim the contract is deployed; it tells you how to deploy it.