# ThermalSlippageGate Release

## What this contract is

ThermalSlippageGate is a Uniswap v4 hook for Kuroshio Trench Buoy Network pools. It blocks any swap whose `sqrtPriceLimitX96` falls outside a configured price envelope. Only the `beforeSwap` callback is enabled (permission flag `0x0080`).

## Contract

- Contract: `ThermalSlippageGate`
- Network: Ethereum Sepolia
- Chain ID: `11155111`
- PoolManager: `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543`

## Constructor arguments (in order)

1. `_manager` — `address` (contract `IPoolManager`): the Uniswap v4 PoolManager the hook is bound to.
2. `_minSqrtPriceX96` — `uint160`: the inclusive lower bound of the allowed sqrt price envelope.
3. `_maxSqrtPriceX96` — `uint160`: the inclusive upper bound of the allowed sqrt price envelope.

The constructor requires `0 < _minSqrtPriceX96 < _maxSqrtPriceX96`.

## Deployment order

1. Confirm the target network is Ethereum Sepolia (chain ID `11155111`).
2. Confirm the PoolManager at `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543` is live and the deploying account can interact with it.
3. Deploy `ThermalSlippageGate` with the constructor arguments above, using the mined CREATE2 salt whose low 14 bits are `0x0080`.
4. Record the hook address, transaction hash and block confirmation.

## Command to run

Use your own wallet to sign the deployment. No private key, mnemonic or credential is included here.

Example (fill in the values):

```sh
forge create src/ThermalSlippageGate.sol:ThermalSlippageGate \
  --rpc-url $SEPOLIA_RPC_URL \
  --constructor-args 0xE03A1074c86CFeDd5C142C4F04F1a1536e203543 4295128740 1461446703485210103287273052203988822378723970340 \
  --create2-salt <your-mined-salt-with-low-14-bits-0x0080>
```

## What to check once the contract is live

1. The contract address matches the CREATE2 prediction from the salt with low 14 bits `0x0080`.
2. `getHookPermissions()` returns `beforeSwap = true` and every other callback flag `false`.
3. `minSqrtPriceX96()` returns `4295128740`.
4. `maxSqrtPriceX96()` returns `1461446703485210103287273052203988822378723970340`.
5. `guardedSwaps(poolId)` increments for each accepted in-band swap.
6. Swaps with `sqrtPriceLimitX96` below `4295128740` or above `1461446703485210103287273052203988822378723970340` revert with `PriceLimitOutOfBand`.
7. Accepted swaps emit `BandAccepted(poolId, limitX96)`.
8. The hook is bound to PoolManager `0xE03A1074c86CFeDd5C142C4F04F1a1536e203543` via `BaseHook`.

## What this step did not do

This step writes the release package only. It does not broadcast the live Sepolia deployment, and it does not record the hook address, CREATE2 salt or transaction hash onchain.