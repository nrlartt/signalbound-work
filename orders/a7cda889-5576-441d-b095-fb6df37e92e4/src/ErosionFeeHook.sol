// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";

contract ErosionFeeHook is BaseHook {
    using PoolIdLibrary for PoolKey;

    uint24 public constant INITIAL_FEE = 10000;
    uint24 public constant FEE_STEP = 1000;
    uint24 public constant FLOOR_FEE = 2000;
    uint256 public constant HOUR = 3600;

    mapping(bytes32 => uint256) public initTime;

    constructor(IPoolManager _poolManager) BaseHook(_poolManager) {}

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.afterInitialize = true;
        p.beforeSwap = true;
    }

    function _afterInitialize(address, PoolKey calldata key, uint160, int24) internal override returns (bytes4) {
        initTime[PoolId.unwrap(key.toId())] = block.timestamp;
        return IHooks.afterInitialize.selector;
    }

    function _beforeSwap(address, PoolKey calldata key, IPoolManager.SwapParams calldata, bytes calldata) internal override returns (bytes4, BeforeSwapDelta, uint24) {
        uint256 elapsed = block.timestamp - initTime[PoolId.unwrap(key.toId())];
        uint256 hoursElapsed = elapsed / HOUR;
        uint256 fee = INITIAL_FEE;
        if (hoursElapsed * FEE_STEP >= INITIAL_FEE - FLOOR_FEE) {
            fee = FLOOR_FEE;
        } else {
            fee = INITIAL_FEE - uint24(hoursElapsed * FEE_STEP);
        }
        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, uint24(fee));
    }
}
