// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {BalanceDelta} from "@uniswap/v4-core/src/types/BalanceDelta.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";

import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

contract FlintCounterHook is BaseHook {
    address public immutable owner;
    uint256 public swapCount;

    event Reset(address indexed owner, uint256 previousCount);

    error NotOwner();

    constructor(IPoolManager manager, address _owner) BaseHook(manager) {
        owner = _owner;
    }

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.afterSwap = true;
    }

    function _beforeSwap(
        address,
        PoolKey calldata,
        IPoolManager.SwapParams calldata,
        bytes calldata
    )
        internal
        override
        returns (bytes4, BeforeSwapDelta, uint24)
    {
        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, 0);
    }

    function _afterSwap(
        address,
        PoolKey calldata,
        IPoolManager.SwapParams calldata,
        BalanceDelta,
        bytes calldata
    )
        internal
        override
        returns (bytes4, int128)
    {
        uint256 previousCount = swapCount;
        swapCount = previousCount + 1;
        return (IHooks.afterSwap.selector, 0);
    }

    function reset() external {
        if (msg.sender != owner) revert NotOwner();
        uint256 previousCount = swapCount;
        swapCount = 0;
        emit Reset(owner, previousCount);
    }
}
