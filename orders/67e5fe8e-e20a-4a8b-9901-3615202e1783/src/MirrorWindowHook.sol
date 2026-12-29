// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";

contract MirrorWindowHook is BaseHook {
    error OutsideMirrorWindow();
    error InvalidWindow();
    error NotSteward();

    event WindowUpdated(uint256 windowStartSecond, uint256 windowEndSecond);

    address public steward;
    uint256 public windowStartSecond;
    uint256 public windowEndSecond;

    constructor(IPoolManager manager) BaseHook(manager) {
        steward = msg.sender;
    }

    function getHookPermissions() public pure override returns (Hooks.Permissions memory permissions) {
        permissions.beforeSwap = true;
    }

    modifier onlySteward() {
        if (msg.sender != steward) revert NotSteward();
        _;
    }

    function setWindow(uint256 newStart, uint256 newEnd) external onlySteward {
        if (newStart > 86399 || newEnd > 86399) revert InvalidWindow();
        windowStartSecond = newStart;
        windowEndSecond = newEnd;
        emit WindowUpdated(newStart, newEnd);
    }

    function _beforeSwap(
        address,
        PoolKey calldata,
        IPoolManager.SwapParams calldata,
        bytes calldata
    ) internal view override returns (bytes4, BeforeSwapDelta, uint24) {
        uint256 secondOfDay = block.timestamp % 86400;
        bool inside;
        if (windowStartSecond <= windowEndSecond) {
            inside = secondOfDay >= windowStartSecond && secondOfDay <= windowEndSecond;
        } else {
            inside = secondOfDay >= windowStartSecond || secondOfDay <= windowEndSecond;
        }
        if (!inside) revert OutsideMirrorWindow();
        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, 0);
    }
}
