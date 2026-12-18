# GuildPoolGate Release

## What this contract is

GuildPoolGate is an Uniswap v4 hook for Copperkiln Ceramic Guild pools. It binds to a Uniswap v4 PoolManager and permits pool initialization only when the pool fee is at most 10000 (1%). Every approved pool is recorded with its creator and fee, and the hook holds no tokens and has no owner.

## Deployment order

1. Contract: GuildPoolGate
2. Network: Sepolia (chain id 11155111)
3. PoolManager it is bound to: 0xE03A1074c86CFeDd5C142C4F04F1a1536e203543
4. Constructor arguments (in order):
   - manager: address (contract IPoolManager) = 0xE03A1074c86CFeDd5C142C4F04F1a1536e203543
5. Command to run: `forge script script/DeployGuildPoolGate.s.sol --rpc-url $SEPOLIA_RPC_URL --account $DEPLOY_ACCOUNT --broadcast`
   (The deployment script must use a mined CREATE2 salt so that the low 14 bits of the deployed hook address equal exactly 8192.)

## What to check once the contract is live

- The deployed hook address low 14 bits equal exactly 8192 (permission flag beforeInitialize).
- `getHookPermissions()` returns `beforeInitialize = true` and every other flag false.
- `beforeInitialize` reverts `FeeTooHigh` when `key.fee > 10000`.
- `beforeInitialize` succeeds when `key.fee <= 10000`, increments `approvedPools`, stores `initializedBy[poolId] = sender` and `feeOf[poolId] = key.fee`, emits `PoolApproved`, and returns the `beforeInitialize` selector.
- The hook holds no tokens and has no owner.

## Permissions declared by the hook

- beforeInitialize: true (BEFORE_INITIALIZE_FLAG = 1 << 13 = 8192)
- beforeSwap: false
- afterSwap: false
- beforeAddLiquidity: false
- afterAddLiquidity: false
- beforeRemoveLiquidity: false
- afterRemoveLiquidity: false
- beforeDonate: false
- afterDonate: false