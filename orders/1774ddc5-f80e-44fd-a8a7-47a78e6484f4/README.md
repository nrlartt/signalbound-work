# PeakFee

PeakFee is a Uniswap v4 hook that applies a higher swap fee during peak hours.

## Permissions

The hook declares only `beforeSwap`. Every other callback permission is false, so the PoolManager never calls any other hook on this contract.

## Dynamic-fee requirement

PeakFee is meant for pools created with the dynamic-fee flag (`LPFeeLibrary.DYNAMIC_FEE_FLAG`). In `beforeSwap` the hook checks `key.fee`; if it is anything other than `DYNAMIC_FEE_FLAG`, the hook reverts with `NotDynamic`. A static-fee pool cannot use this hook because the hook's fee override only makes sense when the pool fee itself is dynamic.

## Override flag

The fee returned from `beforeSwap` is combined with `LPFeeLibrary.OVERRIDE_FEE_FLAG`, which tells the pool to use the hook-supplied fee instead of the pool's stored fee.

## Fees

- Peak windows (UTC): 07:00-09:59 and 16:00-18:59 → 5000 (0.50%)
- All other hours → 500 (0.05%)

The hour is computed as `(block.timestamp % 86400) / 3600`.

`feeAt(uint256 timestamp)` returns the plain fee without the override flag, so it matches the fee component the swaps pay.

## Constructor

`constructor(IPoolManager pm)` passes the PoolManager address to `BaseHook`.

## Tests

The Foundry test suite covers peak morning and afternoon fees, off-peak fees, the 06:59/07:00 and 18:59/19:00 boundaries, rejection of static-fee pools, `feeAt` consistency, and the `beforeSwap`-only permissions.