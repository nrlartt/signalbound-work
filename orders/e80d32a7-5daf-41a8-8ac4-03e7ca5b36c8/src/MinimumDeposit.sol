// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import "@uniswap/v4-core/src/interfaces/IHooks.sol";
import "@uniswap/v4-core/src/types/PoolKey.sol";
import "@uniswap/v4-core/src/libraries/Hooks.sol";
import "@uniswap/v4-periphery/src/utils/BaseHook.sol";

contract MinimumDeposit is BaseHook {
    error DepositTooSmall(uint256 delta, uint256 minLiquidity);

    uint128 public immutable minLiquidity;

    constructor(IPoolManager pm, uint128 _minLiquidity) BaseHook(pm) {
        minLiquidity = _minLiquidity;
    }

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.beforeAddLiquidity = true;
    }

    function _beforeAddLiquidity(
        address,
        PoolKey calldata,
        IPoolManager.ModifyLiquidityParams calldata params,
        bytes calldata
    )
        internal
        override
        returns (bytes4)
    {
        if (params.liquidityDelta > 0) {
            uint256 delta = uint256(params.liquidityDelta);
            if (delta < uint256(minLiquidity)) {
                revert DepositTooSmall(delta, uint256(minLiquidity));
            }
        }
        return IHooks.beforeAddLiquidity.selector;
    }
}