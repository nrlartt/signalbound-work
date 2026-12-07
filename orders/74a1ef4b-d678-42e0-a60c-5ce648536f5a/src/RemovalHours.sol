// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import {PoolId} from "@uniswap/v4-core/src/types/PoolId.sol";

import {PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

contract RemovalHours is BaseHook {
    error BadHours();
    error Closed(uint8 hour);

    uint8 public immutable openHour;
    uint8 public immutable closeHour;

    constructor(IPoolManager manager, uint8 _openHour, uint8 _closeHour) BaseHook(manager) {
        if (_openHour >= 24 || _closeHour >= 24 || _openHour >= _closeHour) {
            revert BadHours();
        }
        openHour = _openHour;
        closeHour = _closeHour;
    }

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.beforeRemoveLiquidity = true;
    }

    function _beforeRemoveLiquidity(
        address sender,
        PoolKey calldata key,
        IPoolManager.ModifyLiquidityParams calldata params,
        bytes calldata data
    )
        internal
        override
        returns (bytes4)
    {
        uint8 hour = uint8((block.timestamp % 86400) / 3600);
        if (!(openHour <= hour && hour < closeHour)) {
            revert Closed(hour);
        }
        return IHooks.beforeRemoveLiquidity.selector;
    }

    function isOpenAt(uint256 timestamp) public view returns (bool) {
        uint8 hour = uint8((timestamp % 86400) / 3600);
        return openHour <= hour && hour < closeHour;
    }
}
