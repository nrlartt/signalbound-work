// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import {StateLibrary} from "@uniswap/v4-core/src/libraries/StateLibrary.sol";
import {LPFeeLibrary} from "@uniswap/v4-core/src/libraries/LPFeeLibrary.sol";

contract TerraceStepFeeHook is BaseHook {
    using PoolIdLibrary for PoolKey;
    using StateLibrary for IPoolManager;

    uint24 public constant FEE_NEAR = 500; // 0.05%
    uint24 public constant FEE_MID = 3000; // 0.30%
    uint24 public constant FEE_FAR = 10000; // 1.00%
    int24 public constant NEAR_TICKS = 100;
    int24 public constant MID_TICKS = 500;

    mapping(PoolId => int24) public referenceTick;

    constructor(IPoolManager manager) BaseHook(manager) {}

    function getHookPermissions() public pure override returns (Hooks.Permissions memory permissions) {
        permissions.beforeSwap = true;
        permissions.afterInitialize = true;
    }

    function _afterInitialize(
        address,
        PoolKey calldata key,
        uint160,
        int24 tick
    ) internal override returns (bytes4) {
        referenceTick[key.toId()] = tick;
        return IHooks.afterInitialize.selector;
    }

    function _beforeSwap(
        address,
        PoolKey calldata key,
        IPoolManager.SwapParams calldata,
        bytes calldata
    ) internal override returns (bytes4, BeforeSwapDelta, uint24) {
        PoolId id = key.toId();
        (, int24 currentTick,,) = poolManager.getSlot0(id);
        int24 ref = referenceTick[id];
        uint256 distance = _abs(currentTick - ref);
        uint24 fee;
        if (distance <= uint256(int256(NEAR_TICKS))) {
            fee = FEE_NEAR;
        } else if (distance <= uint256(int256(MID_TICKS))) {
            fee = FEE_MID;
        } else {
            fee = FEE_FAR;
        }
        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, fee | LPFeeLibrary.OVERRIDE_FEE_FLAG);
    }

    function _abs(int24 value) internal pure returns (uint256) {
        if (value < 0) {
            return uint256(int256(-value));
        }
        return uint256(int256(value));
    }
}
