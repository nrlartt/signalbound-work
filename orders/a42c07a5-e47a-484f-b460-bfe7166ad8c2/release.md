# RangeFloor Release

## What this contract is

RangeFloor is a Uniswap v4 hook that refuses liquidity positions that are too narrow. It is attached to a Uniswap v4 PoolManager and only intercepts `beforeAddLiquidity`. When someone tries to add liquidity, the hook measures `tickUpper - tickLower`. If that width is smaller than the configured `minTickWidth`, the hook reverts with `RangeTooNarrow(width, minimum)`. Otherwise it returns the `beforeAddLiquidity` selector and the position is allowed. Removing liquidity and swapping are not affected; the hook enables no permissions for those callbacks.

## What goes live, where, and with what arguments

- Contract: `RangeFloor`
- Network: Ethereum Sepolia
- Chain ID: 11155111
- PoolManager (the hook is bound to this): `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`
- Constructor arguments, in order:
  1. `manager` (address / contract IPoolManager): `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`
  2. `_minTickWidth` (int24): `10`
- Permissions declared: only `beforeAddLiquidity` is `true`; every other callback permission is `false`.

## Deployment command

Run this from the customer's own wallet. No private key, mnemonic, or credential is included here.

```bash
forge script script/DeployRangeFloor.s.sol \
  --rpc-url $SEPOLIA_RPC_URL \
  --account $WALLET_ACCOUNT \
  --broadcast
```

Replace `$SEPOLIA_RPC_URL` with your Sepolia RPC endpoint and `$WALLET_ACCOUNT` with the named account in your Foundry keystore that holds Sepolia ETH for gas. The deployment uses CREATE2 with a mined salt so the resulting hook address has its permission bits set to `beforeAddLiquidity` alone.

## What to check once the contract is live

1. Confirm the deployment transaction succeeded on Sepolia and record the transaction hash.
2. Confirm the hook address equals the mined CREATE2 address whose address bits encode `beforeAddLiquidity` alone.
3. Call `getHookPermissions()` on the deployed hook and verify only `beforeAddLiquidity` is `true`.
4. Confirm the hook is bound to PoolManager `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`.
5. Confirm `minTickWidth()` returns `10`.
6. Verify that adding liquidity with a width below 10 ticks reverts with `RangeTooNarrow(width, 10)`, while a width of exactly 10 ticks and wider ranges are accepted.
7. Verify that swaps and liquidity removals in pools using this hook are unaffected.

## What this step did not do

This release package does not perform the Sepolia deployment, does not mine the CREATE2 salt, and does not provide the onchain hook address or deployment transaction hash. Those remain for the customer to execute and record.