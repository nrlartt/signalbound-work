// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {BeforeSwapDelta} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import {BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

contract RehearsalHours is BaseHook {
    error OutsideHours(uint8 hour, uint8 openHour, uint8 closeHour);

    uint8 public immutable openHour;
    uint8 public immutable closeHour;

    constructor(IPoolManager manager, uint8 _openHour, uint8 _closeHour) BaseHook(manager) {
        require(_openHour <= 23, "openHour must be 0..23");
        require(_closeHour <= 23, "closeHour must be 0..23");
        require(_openHour != _closeHour, "openHour must differ from closeHour");
        openHour = _openHour;
        closeHour = _closeHour;
    }

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.beforeSwap = true;
        p.afterSwap = false;
        p.beforeDonate = false;
        p.afterDonate = false;
        p.beforeInitialize = false;
        p.afterInitialize = false;
        p.beforeAddLiquidity = false;
        p.afterAddLiquidity = false;
        p.beforeRemoveLiquidity = false;
        p.afterRemoveLiquidity = false;
    }

    function _beforeSwap(
        address sender,
        PoolKey calldata key,
        IPoolManager.SwapParams calldata params,
        bytes calldata hookData
    )
        internal
        override
        returns (bytes4, BeforeSwapDelta delta, uint24 fee)
    {
        uint8 hour = uint8((block.timestamp / 3600) % 24);

        bool inside;
        if (openHour < closeHour) {
            inside = hour >= openHour && hour < closeHour;
        } else {
            inside = hour >= openHour || hour < closeHour;
        }

        if (!inside) {
            revert OutsideHours(hour, openHour, closeHour);
        }

        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, 0);
    }
}
