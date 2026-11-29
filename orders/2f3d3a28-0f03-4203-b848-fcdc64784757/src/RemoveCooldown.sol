// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId} from "@uniswap/v4-core/src/types/PoolId.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";

contract RemoveCooldown is BaseHook {
    uint256 public constant COOLDOWN = 3600;

    mapping(bytes32 => mapping(address => uint256)) public lastAddTime;

    error CooldownActive(uint256 readyAt);

    constructor(IPoolManager poolManager) BaseHook(poolManager) {}

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.beforeAddLiquidity = true;
        p.beforeRemoveLiquidity = true;
    }

    function _beforeAddLiquidity(
        address sender,
        PoolKey calldata key,
        IPoolManager.ModifyLiquidityParams calldata params,
        bytes calldata data
    )
        internal
        override
        returns (bytes4)
    {
        bytes32 poolId = PoolId.unwrap(PoolIdLibrary.toId(key));
        lastAddTime[poolId][sender] = block.timestamp;
        return IHooks.beforeAddLiquidity.selector;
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
        bytes32 poolId = PoolId.unwrap(PoolIdLibrary.toId(key));
        uint256 lastTime = lastAddTime[poolId][sender];
        if (lastTime != 0 && block.timestamp < lastTime + COOLDOWN) {
            revert CooldownActive(lastTime + COOLDOWN);
        }
        return IHooks.beforeRemoveLiquidity.selector;
    }
}
