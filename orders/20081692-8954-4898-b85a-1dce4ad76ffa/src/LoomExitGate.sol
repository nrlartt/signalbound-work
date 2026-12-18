// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

contract LoomExitGate is BaseHook {
    uint256 public immutable maxRemoval;

    constructor(IPoolManager manager, uint256 maxRemoval_) BaseHook(manager) {
        require(maxRemoval_ > 0, "ZeroCap");
        maxRemoval = maxRemoval_;
    }

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.beforeRemoveLiquidity = true;
    }

    function _beforeRemoveLiquidity(
        address,
        PoolKey calldata,
        IPoolManager.ModifyLiquidityParams calldata params,
        bytes calldata
    )
        internal
        override
        returns (bytes4)
    {
        uint256 removed = params.liquidityDelta < 0 ? uint256(-params.liquidityDelta) : 0;
        if (removed > maxRemoval) {
            revert RemovalTooLarge(removed, maxRemoval);
        }
        return this.beforeRemoveLiquidity.selector;
    }

    function wouldAllow(int256 liquidityDelta) public view returns (bool) {
        uint256 removed = liquidityDelta < 0 ? uint256(-liquidityDelta) : 0;
        return removed <= maxRemoval;
    }

    error RemovalTooLarge(uint256 removed, uint256 maxRemoval);
}