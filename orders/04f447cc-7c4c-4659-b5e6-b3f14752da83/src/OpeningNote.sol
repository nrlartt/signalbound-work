// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import {PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";

import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

contract OpeningNote is BaseHook {
    struct Opening {
        uint160 sqrtPriceX96;
        int24 tick;
        uint40 at;
    }

    mapping(bytes32 => Opening) private openings;
    uint256 private recordedCount_;

    event Opened(PoolId indexed id, uint160 sqrtPriceX96, int24 tick);

    error NotRecorded(PoolId id);

    constructor(IPoolManager pm) BaseHook(pm) {}

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.afterInitialize = true;
    }

    function _afterInitialize(
        address,
        PoolKey calldata key,
        uint160 sqrtPriceX96,
        int24 tick
    ) internal override returns (bytes4) {
        bytes32 id = PoolId.unwrap(PoolIdLibrary.toId(key));
        openings[id] = Opening({sqrtPriceX96: sqrtPriceX96, tick: tick, at: uint40(block.timestamp)});
        recordedCount_ += 1;
        emit Opened(PoolId.wrap(id), sqrtPriceX96, tick);
        return IHooks.afterInitialize.selector;
    }

    function openingOf(PoolId id) public view returns (uint160 sqrtPriceX96, int24 tick, uint40 at) {
        bytes32 raw = PoolId.unwrap(id);
        Opening storage o = openings[raw];
        if (o.at == 0) revert NotRecorded(id);
        return (o.sqrtPriceX96, o.tick, o.at);
    }

    function recordedCount() public view returns (uint256) {
        return recordedCount_;
    }
}
