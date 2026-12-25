// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";

contract TurbinePauseHook is BaseHook {
    using PoolIdLibrary for PoolKey;

    address public immutable controller;

    mapping(PoolId => bool) public poolFrozen;
    mapping(PoolId => uint256) public completedSwaps;

    event PoolFreezeToggled(PoolId indexed id, bool frozen);
    event SwapCleared(PoolId indexed id, address indexed sender);

    error NotController();
    error PoolUnderMaintenance(PoolId id);

    constructor(IPoolManager _manager, address _controller) BaseHook(_manager) {
        require(_controller != address(0), "zero controller");
        controller = _controller;
    }

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.beforeSwap = true;
    }

    function setPoolFrozen(PoolId id, bool frozen) external {
        if (msg.sender != controller) revert NotController();
        poolFrozen[id] = frozen;
        emit PoolFreezeToggled(id, frozen);
    }

    function _beforeSwap(
        address sender,
        PoolKey calldata key,
        IPoolManager.SwapParams calldata,
        bytes calldata
    ) internal override returns (bytes4, BeforeSwapDelta, uint24) {
        PoolId id = key.toId();
        if (poolFrozen[id]) revert PoolUnderMaintenance(id);
        completedSwaps[id] += 1;
        emit SwapCleared(id, sender);
        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, 0);
    }
}
