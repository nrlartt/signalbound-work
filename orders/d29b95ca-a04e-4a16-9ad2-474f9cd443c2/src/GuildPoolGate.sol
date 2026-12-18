// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import {PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";

import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

contract GuildPoolGate is BaseHook {
    uint256 public approvedPools;

    mapping(PoolId => address) public initializedBy;
    mapping(PoolId => uint24) public feeOf;

    event PoolApproved(PoolId indexed id, address indexed creator, uint24 fee);

    error FeeTooHigh(uint24 fee);

    constructor(IPoolManager manager) BaseHook(manager) {}

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.beforeInitialize = true;
    }

    function _beforeInitialize(
        address sender,
        PoolKey calldata key,
        uint160 sqrtPriceX96
    )
        internal
        override
        returns (bytes4)
    {
        if (key.fee > 10000) revert FeeTooHigh(key.fee);

        PoolId poolId = PoolIdLibrary.toId(key);

        approvedPools += 1;
        initializedBy[poolId] = sender;
        feeOf[poolId] = key.fee;

        emit PoolApproved(poolId, sender, key.fee);

        return IHooks.beforeInitialize.selector;
    }
}
