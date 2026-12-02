// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {BeforeSwapDelta} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import {BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

contract SwapCeiling is BaseHook {
    error ZeroCeiling();
    error SwapTooBig(uint256 requested, uint256 ceiling);

    uint128 public immutable maxAmount;

    constructor(IPoolManager pm, uint128 maxAmount_) BaseHook(pm) {
        if (maxAmount_ == 0) revert ZeroCeiling();
        maxAmount = maxAmount_;
    }

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.beforeSwap = true;
    }

    function _beforeSwap(
        address sender,
        PoolKey calldata key,
        IPoolManager.SwapParams calldata params,
        bytes calldata hookData
    )
        internal
        override
        returns (bytes4, BeforeSwapDelta, uint24)
    {
        uint256 requested = uint256(params.amountSpecified > 0 ? params.amountSpecified : -params.amountSpecified);
        if (requested > uint256(maxAmount)) revert SwapTooBig(requested, uint256(maxAmount));
        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, 0);
    }
}
