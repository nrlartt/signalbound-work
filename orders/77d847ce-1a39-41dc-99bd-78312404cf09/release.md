# QuietHoursFeeHook Release

## Contract

- Contract: QuietHoursFeeHook
- Network: Ethereum Sepolia
- Chain ID: 11155111
- PoolManager bound to: 0xE03A1074c86CFeDd5C142C4F04F1a1536e203543

## Deployment order

1. Deploy QuietHoursFeeHook to Ethereum Sepolia.
2. Constructor argument `_poolManager` (address): 0xE03A1074c86CFeDd5C142C4F04F1a1536e203543.
3. Run the Foundry deployment command configured for the service deployer, for example `forge create src/QuietHoursFeeHook.sol:QuietHoursFeeHook --constructor-args 0xE03A1074c86CFeDd5C142C4F04F1a1536e203543 --rpc-url $SEPOLIA_RPC_URL --private-key $DEPLOYER_PRIVATE_KEY`.
4. Record the deployed hook address. Because this is a Uniswap v4 hook, the address must contain the permission bits declared by `getHookPermissions()`; an arbitrary address is not sufficient.

## Permissions declared

- beforeInitialize: true
- beforeSwap: true

## Post-deployment checks

- Confirm the deployed bytecode matches the compiled QuietHoursFeeHook artifact.
- Confirm `getHookPermissions()` reports beforeInitialize and beforeSwap enabled.
- Confirm the hook is bound to PoolManager 0xE03A1074c86CFeDd5C142C4F04F1a1536e203543.
- Confirm initialization rejects pools without the dynamic fee flag.
- Confirm beforeSwap returns 2000 pips during 08:00-20:00 UTC and 4500 pips otherwise, with ScheduleFeeApplied emitted.

## Purpose

QuietHoursFeeHook is a Uniswap v4 hook that enforces dynamic LP fee overrides: it rejects pools without the dynamic fee flag during initialization and returns 0.20% during active hours (08:00-20:00 UTC) or 0.45% off-peak during swaps.
