# VolumeStepFeeHook release

## Contract

- Contract: `VolumeStepFeeHook`
- Network: Ethereum Sepolia
- Chain ID: `11155111`
- PoolManager: `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`

## Deployment order

1. Deploy `VolumeStepFeeHook` on Ethereum Sepolia.
2. Pass the verified Sepolia PoolManager as the constructor argument:
   - `manager` (`address`): `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`
3. Run the deployment transaction using the service's configured deployer.
4. Because this is a Uniswap v4 hook, deploy it to an address whose low permission bits match the declared permissions. The required permission bits are `0x2080` for `beforeInitialize` and `beforeSwap`.
5. After deployment, verify:
   - `poolManager()` returns `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`.
   - `getHookPermissions()` returns `beforeInitialize = true` and `beforeSwap = true`, with all other permissions false.
   - The deployed address satisfies the hook permission bitmap.
   - The contract is not claimed as already deployed until the transaction is confirmed.

## Constructor arguments

- `manager` (`address`): `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`

## What the contract is for

`VolumeStepFeeHook` is a Uniswap v4 hook that rejects pools without the dynamic fee flag during `beforeInitialize`. During `beforeSwap`, it inspects the absolute `amountSpecified` and returns a tiered dynamic LP fee: 1500 pips for swaps up to 1e18 units, 3000 pips for swaps above 1e18 through 10e18 units, and 6000 pips for swaps above 10e18 units, with a hard ceiling of 10000 pips. It emits `TierFeeApplied` and returns a zero `BeforeSwapDelta` with the LP fee override flag enabled.
