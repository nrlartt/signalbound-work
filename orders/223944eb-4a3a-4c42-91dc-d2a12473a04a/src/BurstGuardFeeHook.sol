// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {LPFeeLibrary} from "@uniswap/v4-core/src/libraries/LPFeeLibrary.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";

contract BurstGuardFeeHook is BaseHook {
    using PoolIdLibrary for PoolKey;

    uint24 public constant BASE_FEE = 2000;
    uint24 public constant BURST_FEE = 5000;
    uint256 public constant BURST_WINDOW = 12 seconds;

    mapping(PoolId => uint256) public lastSwapTimestamp;

    event BurstFeeApplied(PoolId indexed poolId, uint24 fee, uint256 lastSwapTimestamp);

    error NotDynamicFee();

    constructor(IPoolManager _poolManager) BaseHook(_poolManager) {}

    function getHookPermissions() public pure override returns (Hooks.Permissions memory) {
        return Hooks.Permissions({
            beforeInitialize: true,
            afterInitialize: false,
            beforeAddLiquidity: false,
            afterAddLiquidity: false,
            beforeRemoveLiquidity: false,
            afterRemoveLiquidity: false,
            beforeSwap: true,
            afterSwap: false,
            beforeDonate: false,
            afterDonate: false,
            beforeSwapReturnDelta: false,
            afterSwapReturnDelta: false,
            afterAddLiquidityReturnDelta: false,
            afterRemoveLiquidityReturnDelta: false
        });
    }

    function _beforeInitialize(address, PoolKey calldata key, uint160) internal override returns (bytes4) {
        if (!LPFeeLibrary.isDynamicFee(key.fee)) {
            revert NotDynamicFee();
        }
        return IHooks.beforeInitialize.selector;
    }

    function _beforeSwap(
        address,
        PoolKey calldata key,
        IPoolManager.SwapParams calldata,
        bytes calldata
    ) internal override returns (bytes4, BeforeSwapDelta, uint24) {
        PoolId poolId = key.toId();
        uint256 last = lastSwapTimestamp[poolId];
        uint24 fee;
        if (last != 0 && block.timestamp - last < BURST_WINDOW) {
            fee = BURST_FEE;
        } else {
            fee = BASE_FEE;
        }
        lastSwapTimestamp[poolId] = block.timestamp;
        emit BurstFeeApplied(poolId, fee, block.timestamp);
        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, fee);
    }
}
