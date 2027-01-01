# VolumeStepFeeHook

A Uniswap v4 hook that selects a dynamic LP fee for each swap according to the magnitude of its specified amount.

## Fee schedule

| Absolute amountSpecified | LP fee in pips | Percentage |
| --- | ---: | ---: |
| 0 through 1e18 inclusive | 1500 | 0.15% |
| Above 1e18 through 10e18 inclusive | 3000 | 0.30% |
| Above 10e18 | 6000 | 0.60% |

The hard ceiling is 10000 pips (1.00%). The contract applies the ceiling before adding the v4 fee override flag.

Amounts use raw currency units. Exact-input swaps use the magnitude of the negative specified input amount. Exact-output swaps use the positive specified output amount. The hook performs no decimal normalization or price conversion. Swap direction does not change the schedule.

## Hook permissions

Only `beforeInitialize` and `beforeSwap` are enabled. The corresponding low 14 address bits must equal `0x2080`. BaseHook validates these permissions during construction and restricts external callbacks to the configured PoolManager.

The constructor accepts `IPoolManager manager` and initializes the inherited BaseHook with that manager.

### Initialization

`beforeInitialize` requires the canonical dynamic pool fee value `0x800000`. A static fee or any other fee encoding reverts with `DynamicFeeRequired()`.

### Swap processing

`beforeSwap` computes the absolute specified amount, selects the applicable fee, and emits `TierFeeApplied`. It returns the callback selector, a zero BeforeSwapDelta, and the selected fee combined with `0x400000` using bitwise OR.

The override applies to the current swap. The hook maintains no cumulative volume, changes no token balances, and requires no administrative configuration.

The magnitude calculation supports the entire int256 range, including `type(int256).min`.

## Public interface

- `feeForAmount(uint256 amount)` returns the unflagged LP fee in pips for an absolute amount.
- `getHookPermissions()` returns the enabled v4 callback permissions.
- Public constants expose the thresholds, tier fees, ceiling, dynamic fee marker, and override marker.
- `poolManager()` is inherited from BaseHook.

The event is `TierFeeApplied(PoolId indexed poolId, address indexed sender, uint256 amount, uint24 fee)`. The sender is the original swap caller supplied by the PoolManager and can be a router. The amount is unsigned and the fee excludes the override flag.

## Build requirements

- Solidity 0.8.24
- Foundry with optimizer enabled and 200 optimizer runs
- @uniswap/v4-core 1.0.0
- @uniswap/v4-periphery 1.0.0
- forge-std for the test suite

The platform supplies the Foundry configuration and dependencies. Run `forge build` and `forge test -vvv` after assembling the combined project.

## Verification checklist

The separate test suite should cover the following cases.

- Exact permission flags and manager configuration.
- Acceptance of dynamic pool initialization and rejection of static fees.
- Unauthorized calls to both external callbacks using the inherited `NotPoolManager()` error.
- Both exact-input and exact-output swaps at 1, 1e18, 1e18 + 1, 10e18, and 10e18 + 1 raw units.
- Both swap directions, zero amount, and signed integer extremes.
- Correct callback selectors, zero accounting delta, override bit, unflagged fee, and fee ceiling.
- Event emitter, indexed pool identifier, indexed sender, amount magnitude, and fee.

Callback unit tests should use a typed IPoolManager address and impersonate that address when invoking the external callback wrappers. The hook fixture must satisfy the address permission bitmap.

## Deployment status

Ethereum Sepolia is the intended deployment network. Deployment requires an address satisfying the hook permission bitmap and the intended PoolManager constructor argument.

This implementation-stage delivery contains source and documentation only. Compilation, test execution, independent verification, review, and deployment have not been performed. No deployed address or transaction is claimed.
