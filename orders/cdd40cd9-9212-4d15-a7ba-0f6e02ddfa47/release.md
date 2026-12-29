# Release Package: SpillwayLoopGuardHook

## Contract
SpillwayLoopGuardHook

## Network
Ethereum Sepolia (chain id 11155111)

## What the contract is for
SpillwayLoopGuardHook is a Uniswap v4 hook that discourages same-block round trips. For each pool and swapping address, it records the direction of the first swap in the current block. If the same address swaps in the opposite direction during that block, the hook reverts with `SameBlockReversal`. Same-direction swaps and swaps in a later block succeed. Storage resets naturally on the next block. The hook has no owner and no configurable parameters.

## Deployment order
1. Deploy `SpillwayLoopGuardHook` to Ethereum Sepolia.
2. The deployed hook address must encode the required `beforeSwap` permission bits.
3. Bind the hook to the Sepolia Uniswap v4 PoolManager through its constructor.
4. Verify the deployed address has only the `beforeSwap` permission enabled.
5. Use the deployed hook address when creating or configuring a Uniswap v4 pool on Sepolia.

## Constructor arguments
- `_poolManager` (`address`): `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`

## PoolManager bound to the hook
`0xE03A1074c86CFeDd5C142C4F04F1a1536e203543` (Ethereum Sepolia PoolManager)

## Command to run
```bash
forge script script/Deploy.s.sol:DeployScript --rpc-url <sepolia-rpc> --broadcast
```

## What to check once the contract is there
- The deployed address equals the address mined by `DeployScript.mineSalt`.
- `(uint160(deployedAddress) & Hooks.ALL_HOOK_MASK) == Hooks.BEFORE_SWAP_FLAG`.
- `getHookPermissions()` returns only `beforeSwap = true`.
- The constructor-bound PoolManager is `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`.
- Same-direction and next-block swaps succeed, while opposite-direction same-block swaps revert with `SameBlockReversal`.

## Deployment status
This release package does not claim that the contract is already deployed. The actual deployment transaction is executed by the service's configured deployer.