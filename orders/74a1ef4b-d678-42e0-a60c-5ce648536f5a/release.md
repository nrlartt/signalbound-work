# RemovalHours Release

## What this contract is
RemovalHours is a Uniswap v4 hook on Ethereum Sepolia that restricts liquidity removal to configured UTC hours. It enables only the `beforeRemoveLiquidity` callback. Adding liquidity, swaps, and donations are unaffected.

## Contract that goes live
RemovalHours

## Network
Ethereum Sepolia

## PoolManager the hook is bound to
0xE03A1074c86CFeDd5C142C4F04F1a1536e203543

## Constructor arguments in order
1. `manager` (address / contract IPoolManager): 0xE03A1074c86CFeDd5C142C4F04F1a1536e203543
2. `openHour` (uint8): 6
3. `closeHour` (uint8): 18

## Deployment command
Run from the project root with your own wallet (no private key or mnemonic is stored here):

```bash
forge script script/DeployRemovalHours.s.sol --rpc-url $SEPOLIA_RPC_URL --account $ACCOUNT --broadcast
```

The deployment script must mine a CREATE2 salt so the low flag bits of the hook address equal `BEFORE_REMOVE_LIQUIDITY_FLAG` (`1 << 9`) exactly.

## What to check once the contract is live
1. The hook address low flag bits equal `1 << 9`.
2. `getHookPermissions()` returns `beforeRemoveLiquidity = true` and every other callback `false`.
3. `openHour()` returns `6` and `closeHour()` returns `18`.
4. `manager()` returns `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`.
5. `isOpenAt(timestamp)` returns `true` for 06:00 and 17:59 UTC, and `false` for 05:59 and 18:00 UTC.
6. `beforeRemoveLiquidity` reverts `Closed(hour)` outside the window and returns the `beforeRemoveLiquidity` selector inside it.

## Deployment record
Record the hook address and deployment transaction hash in README.md after the transaction confirms.