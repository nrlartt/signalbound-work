// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

contract PolarWindowHook is BaseHook {
    using PoolIdLibrary for PoolKey;

    address public governor;
    bool public zeroForOneOnly;

    mapping(PoolId => uint256) public gatedSwaps;

    error NotGovernor();
    error ReverseSwapBlocked(PoolId poolId, address sender);

    event DirectionLockUpdated(bool nextZeroForOneOnly);
    event DirectionalSwapCleared(PoolId poolId, address sender, bool zeroForOne);

    constructor(IPoolManager _manager, address _governor, bool _zeroForOneOnly)
        BaseHook(_manager)
    {
        require(_governor != address(0), "governor zero");
        governor = _governor;
        zeroForOneOnly = _zeroForOneOnly;
    }

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.beforeSwap = true;
    }

    function setDirectionLock(bool nextZeroForOneOnly) external {
        if (msg.sender != governor) revert NotGovernor();
        zeroForOneOnly = nextZeroForOneOnly;
        emit DirectionLockUpdated(nextZeroForOneOnly);
    }

    function _beforeSwap(
        address sender,
        PoolKey calldata key,
        IPoolManager.SwapParams calldata params,
        bytes calldata
    ) internal override returns (bytes4, BeforeSwapDelta, uint24) {
        PoolId poolId = key.toId();
        if (zeroForOneOnly && !params.zeroForOne) {
            revert ReverseSwapBlocked(poolId, sender);
        }
        gatedSwaps[poolId] += 1;
        emit DirectionalSwapCleared(poolId, sender, params.zeroForOne);
        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, 0);
    }
}
