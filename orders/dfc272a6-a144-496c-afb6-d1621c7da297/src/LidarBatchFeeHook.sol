// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import {LPFeeLibrary} from "@uniswap/v4-core/src/libraries/LPFeeLibrary.sol";

contract LidarBatchFeeHook is BaseHook {
    event DynamicFeeApplied(PoolId indexed id, uint24 fee, uint32 swapCount);

    mapping(PoolId => uint256) public lastSwapBlock;
    mapping(PoolId => uint32) public blockSwapCount;

    constructor(IPoolManager _manager) BaseHook(_manager) {}

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.beforeSwap = true;
    }

    function _beforeSwap(
        address,
        PoolKey calldata key,
        IPoolManager.SwapParams calldata,
        bytes calldata
    ) internal override returns (bytes4, BeforeSwapDelta, uint24) {
        PoolId id = PoolIdLibrary.toId(key);

        if (block.number != lastSwapBlock[id]) {
            lastSwapBlock[id] = block.number;
            blockSwapCount[id] = 0;
        }

        uint24 rawFee = uint24(1000 + uint256(blockSwapCount[id]) * 500);
        if (rawFee > 5000) {
            rawFee = 5000;
        }

        blockSwapCount[id]++;
        emit DynamicFeeApplied(id, rawFee, blockSwapCount[id]);

        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, rawFee | LPFeeLibrary.OVERRIDE_FEE_FLAG);
    }
}
