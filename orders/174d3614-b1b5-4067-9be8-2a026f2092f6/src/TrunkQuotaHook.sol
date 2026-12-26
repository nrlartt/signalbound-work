// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId} from "@uniswap/v4-core/src/types/PoolId.sol";
import {PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {BeforeSwapDelta} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import {BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

contract TrunkQuotaHook is BaseHook {
    using PoolIdLibrary for PoolKey;

    uint64 public immutable windowBlocks;
    uint32 public immutable maxSwapsPerWindow;

    mapping(PoolId => mapping(address => mapping(uint256 => uint32))) public senderWindowSwaps;

    error WindowQuotaExceeded(address sender, uint256 windowId, uint32 maxSwapsPerWindow);
    event QuotaSwapAccepted(PoolId id, address sender, uint256 windowId, uint32 count);

    constructor(IPoolManager _manager, uint64 _windowBlocks, uint32 _maxSwapsPerWindow)
        BaseHook(_manager)
    {
        require(_windowBlocks >= 5 && _windowBlocks <= 1000, "window");
        require(_maxSwapsPerWindow >= 1 && _maxSwapsPerWindow <= 100, "max");
        windowBlocks = _windowBlocks;
        maxSwapsPerWindow = _maxSwapsPerWindow;
    }

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.beforeSwap = true;
    }

    function _beforeSwap(
        address sender,
        PoolKey calldata key,
        IPoolManager.SwapParams calldata,
        bytes calldata
    ) internal override returns (bytes4, BeforeSwapDelta, uint24) {
        PoolId id = key.toId();
        uint256 windowId = block.number / windowBlocks;
        uint32 count = senderWindowSwaps[id][sender][windowId];
        if (count >= maxSwapsPerWindow) {
            revert WindowQuotaExceeded(sender, windowId, maxSwapsPerWindow);
        }
        senderWindowSwaps[id][sender][windowId] = count + 1;
        emit QuotaSwapAccepted(id, sender, windowId, count + 1);
        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, 0);
    }
}
