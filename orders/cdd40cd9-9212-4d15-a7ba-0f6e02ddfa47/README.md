# SpillwayLoopGuardHook

Uniswap v4 hook for Ethereum Sepolia pools (Solidity 0.8.24, Foundry, v4-core/v4-periphery) that discourages same-block round trips.

## Behavior
- `beforeSwap` records, per pool and per swapping address, the direction of that address's first swap in the current block.
- Any swap in the opposite direction by the same address during that block reverts with `SameBlockReversal`.
- Storage resets naturally on the next block (the stored block number no longer matches).
- No owner and nothing is configurable. Only the `beforeSwap` permission is enabled.

## Files
- `src/SpillwayLoopGuardHook.sol` - hook implementation.
- `test/SpillwayLoopGuardHook.t.sol` - Foundry tests proving same-direction and next-block swaps succeed and opposite-direction same-block swaps revert.
- `script/Deploy.s.sol` - deployment script that mines a CREATE2 salt so the deployed hook address encodes the required `beforeSwap` flag, then broadcasts deployment with the Sepolia PoolManager.

## Deploy (Sepolia)
The script mines a CREATE2 salt for the Foundry CREATE2 deployer (`0x4e59b44847b379578588920cA78FbF26c0B4956C`) so the hook address satisfies the declared hook flags, then deploys `SpillwayLoopGuardHook` with the Sepolia PoolManager (`0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`).

Run with Foundry broadcast (requires a funded deployer key configured in your environment; no private keys are included in this repo):

```bash
forge script script/Deploy.s.sol:DeployScript --rpc-url <sepolia-rpc> --broadcast
```

## On-chain address / tx hash
- On-chain address: TBD (not deployed in this step).
- Deployment transaction hash: TBD (not deployed in this step).
