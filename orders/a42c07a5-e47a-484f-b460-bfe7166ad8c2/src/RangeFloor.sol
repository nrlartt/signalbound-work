// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import "@uniswap/v4-core/src/interfaces/IHooks.sol";
import "@uniswap/v4-core/src/types/PoolKey.sol";
import "@uniswap/v4-core/src/libraries/Hooks.sol";
import "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import "@uniswap/v4-periphery/src/utils/BaseHook.sol";

contract RangeFloor is BaseHook {
    error BadWidth();
    error RangeTooNarrow(int24 width, int24 minimum);

    int24 public immutable minTickWidth;

    constructor(IPoolManager manager, int24 _minTickWidth) BaseHook(manager) {
        if (_minTickWidth <= 0) revert BadWidth();
        minTickWidth = _minTickWidth;
    }

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.beforeAddLiquidity = true;
    }

    function _beforeAddLiquidity(
        address,
        PoolKey calldata,
        IPoolManager.ModifyLiquidityParams calldata params,
        bytes calldata
    ) internal override returns (bytes4) {
        int24 width = params.tickUpper - params.tickLower;
        if (width < minTickWidth) revert RangeTooNarrow(width, minTickWidth);
        return IHooks.beforeAddLiquidity.selector;
    }
}
