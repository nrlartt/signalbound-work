// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import {PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";

import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId} from "@uniswap/v4-core/src/types/PoolId.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

contract ThermalSlippageGate is BaseHook {
    uint160 public immutable minSqrtPriceX96;
    uint160 public immutable maxSqrtPriceX96;

    mapping(bytes32 => uint256) public guardedSwaps;

    error PriceLimitOutOfBand(uint160 limitX96, uint160 minX96, uint160 maxX96);

    event BandAccepted(bytes32 indexed poolId, uint160 limitX96);

    constructor(IPoolManager _manager, uint160 _minSqrtPriceX96, uint160 _maxSqrtPriceX96) BaseHook(_manager) {
        require(_minSqrtPriceX96 > 0, "min must be positive");
        require(_minSqrtPriceX96 < _maxSqrtPriceX96, "min must be below max");
        minSqrtPriceX96 = _minSqrtPriceX96;
        maxSqrtPriceX96 = _maxSqrtPriceX96;
    }

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.beforeSwap = true;
    }

    function _beforeSwap(
        address sender,
        PoolKey calldata key,
        IPoolManager.SwapParams calldata params,
        bytes calldata hookData
    )
        internal
        override
        returns (bytes4, BeforeSwapDelta, uint24)
    {
        if (
            params.sqrtPriceLimitX96 < minSqrtPriceX96 ||
            params.sqrtPriceLimitX96 > maxSqrtPriceX96
        ) {
            revert PriceLimitOutOfBand(params.sqrtPriceLimitX96, minSqrtPriceX96, maxSqrtPriceX96);
        }

        bytes32 poolId = PoolId.unwrap(PoolIdLibrary.toId(key));
        guardedSwaps[poolId] += 1;
        emit BandAccepted(poolId, params.sqrtPriceLimitX96);

        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, 0);
    }
}
