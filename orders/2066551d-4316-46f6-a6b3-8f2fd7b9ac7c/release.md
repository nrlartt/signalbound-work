# FlintCounterHook Release

## What this contract is for

FlintCounterHook is a Uniswap v4 hook that counts every completed swap of its pool. It extends BaseHook, binds to a configured PoolManager, and increments a public `swapCount` counter by one inside its `afterSwap` callback only. It never blocks swaps, charges no fee, moves no tokens, and returns zero delta from every callback. Any callback reached from an address other than the configured PoolManager reverts. The owner can reset the count to zero with an owner-only `reset()` that emits `Reset(address indexed owner, uint256 previousCount)`.

## Contract that goes live

- Contract: `FlintCounterHook`
- Network: Ethereum Sepolia
- PoolManager it is bound to: `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`
- Declared hook permission: `afterSwap`

## Constructor arguments (in order)

| # | Name | Type | Value |
|---|------|------|-------|
| 1 | `manager` | `address` (contract `IPoolManager`) | `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543` |
| 2 | `_owner` | `address` | `0x20304B8A69260837d3422473B52E073BEC171848` |

## Deployment command

Sign and send the deployment with your own wallet. No private key, mnemonic, or credential is included here.

```bash
forge create src/FlintCounterHook.sol:FlintCounterHook \
  --rpc-url $SEPOLIA_RPC_URL \
  --constructor-args 0xE03A1074c86CFeDd5C142C4F04F1a1536e203543 0x20304B8A69260837d3422473B52E073BEC171848 \
  --from $DEPLOYER_ADDRESS
```

Replace `$SEPOLIA_RPC_URL` and `$DEPLOYER_ADDRESS` with your own values.

## What to check once the contract is live

1. The deployed contract address matches the transaction receipt.
2. `swapCount()` returns `0`.
3. `owner()` returns `0x20304B8A69260837d3422473B52E073BEC171848`.
4. `getHookPermissions()` reports `afterSwap` enabled and all other callbacks disabled.
5. The hook is bound to PoolManager `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`, so callbacks from any other address revert.

This release package does not deploy the contract onchain, launch the FLNT token, create the Uniswap v4 pool, or send the launch transaction; those belong to a later step.