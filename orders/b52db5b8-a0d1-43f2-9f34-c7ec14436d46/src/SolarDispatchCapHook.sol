// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";

contract SolarDispatchCapHook is BaseHook {
    using PoolIdLibrary for PoolKey;

    uint256 public immutable maxSingleSwap;
    mapping(PoolId => uint256) public clearedSwaps;

    error SwapExceedsDispatchCap(uint256 absAmt, uint256 maxSingleSwap);
    event DispatchSwapCleared(PoolId indexed poolId, address indexed sender, uint256 absAmt);

    constructor(IPoolManager _manager, uint256 _maxSingleSwap) BaseHook(_manager) {
        require(_maxSingleSwap > 0, "maxSingleSwap must be > 0");
        maxSingleSwap = _maxSingleSwap;
    }

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.beforeSwap = true;
    }

    function _beforeSwap(
        address sender,
        PoolKey calldata key,
        IPoolManager.SwapParams calldata params,
        bytes calldata
    ) internal override returns (bytes4, BeforeSwapDelta, uint24) {
        uint256 absAmt = params.amountSpecified < 0
            ? uint256(-params.amountSpecified)
            : uint256(params.amountSpecified);

        if (absAmt > maxSingleSwap) {
            revert SwapExceedsDispatchCap(absAmt, maxSingleSwap);
        }

        PoolId poolId = key.toId();
        clearedSwaps[poolId]++;
        emit DispatchSwapCleared(poolId, sender, absAmt);

        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, 0);
    }
}
