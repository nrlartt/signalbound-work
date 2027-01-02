// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

contract QuietHoursFeeHook is BaseHook {
    uint24 public constant ACTIVE_FEE = 2000;
    uint24 public constant OFFPEAK_FEE = 4500;
    uint256 public constant DYNAMIC_FEE_FLAG = 0x800000;

    error NotDynamicFeePool();

    event ScheduleFeeApplied(uint256 hourUtc, uint24 feePips);

    constructor(IPoolManager _poolManager) BaseHook(_poolManager) {}

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.beforeInitialize = true;
        p.beforeSwap = true;
    }

    function _beforeInitialize(address, PoolKey calldata key, uint160) internal override returns (bytes4) {
        if ((key.fee & DYNAMIC_FEE_FLAG) == 0) revert NotDynamicFeePool();
        return IHooks.beforeInitialize.selector;
    }

    function _beforeSwap(address, PoolKey calldata, IPoolManager.SwapParams calldata, bytes calldata) internal override returns (bytes4, BeforeSwapDelta, uint24) {
        uint256 hourUtc = (block.timestamp / 3600) % 24;
        uint24 fee = (hourUtc >= 8 && hourUtc < 20) ? ACTIVE_FEE : OFFPEAK_FEE;
        emit ScheduleFeeApplied(hourUtc, fee);
        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, fee);
    }
}
