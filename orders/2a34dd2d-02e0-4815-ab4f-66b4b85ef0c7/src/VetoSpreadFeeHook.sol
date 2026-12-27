// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import {BalanceDelta} from "@uniswap/v4-core/src/types/BalanceDelta.sol";
import {StateLibrary} from "@uniswap/v4-core/src/libraries/StateLibrary.sol";

/// @title VetoSpreadFeeHook
/// @notice Uniswap v4 hook for Gran Sasso cavern-research liquidity pools.
///         Returns a dynamic LP fee override based on absolute tick displacement since the prior swap.
contract VetoSpreadFeeHook is BaseHook {
    using PoolIdLibrary for PoolKey;
    using StateLibrary for IPoolManager;

    /// @notice Base fee component in hundredths of a bip (Uniswap v4 fee units).
    uint24 public immutable baseFee;
    /// @notice Quadratic coefficient applied to deltaTick^2.
    uint24 public immutable coeff;
    /// @notice Minimum fee clamp.
    uint24 public immutable minFee;
    /// @notice Maximum fee clamp.
    uint24 public immutable maxFee;

    /// @notice Last observed tick per pool.
    mapping(PoolId => int24) public lastTick;
    /// @notice Whether a pool has an observed tick recorded.
    mapping(PoolId => bool) public hasLastTick;

    /// @notice Emitted when a dynamic fee is computed for a swap.
    event FeeComputed(PoolId indexed poolId, int24 deltaTick, uint24 fee);

    /// @notice Reverts when minFee is greater than maxFee.
    error InvalidFeeBounds();
    /// @notice Reverts when maxFee exceeds the v4 fee cap (1,000,000).
    error FeeExceedsCap();

    constructor(
        IPoolManager _poolManager,
        uint24 _baseFee,
        uint24 _coeff,
        uint24 _minFee,
        uint24 _maxFee
    ) BaseHook(_poolManager) {
        if (_minFee > _maxFee) revert InvalidFeeBounds();
        if (_maxFee > 1000000) revert FeeExceedsCap();
        baseFee = _baseFee;
        coeff = _coeff;
        minFee = _minFee;
        maxFee = _maxFee;
    }

    /// @notice Declares the hook callbacks the PoolManager may call.
    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.beforeSwap = true;
        p.afterSwap = true;
    }

    /// @notice Computes a dynamic LP fee override from absolute tick displacement.
    function _beforeSwap(
        address,
        PoolKey calldata key,
        IPoolManager.SwapParams calldata,
        bytes calldata
    ) internal override returns (bytes4, BeforeSwapDelta, uint24) {
        PoolId id = key.toId();
        // Read the pool's actual current tick from PoolManager state.
        (, int24 currentTick,,) = poolManager.getSlot0(id);

        uint24 fee = baseFee;
        int24 deltaTick = 0;
        if (hasLastTick[id]) {
            int24 prev = lastTick[id];
            int24 delta = currentTick - prev;
            if (delta < 0) delta = -delta;
            deltaTick = delta;
            uint256 d = uint256(int256(delta));
            uint256 computed = uint256(baseFee) + uint256(coeff) * d * d;
            if (computed < minFee) computed = minFee;
            if (computed > maxFee) computed = maxFee;
            fee = uint24(computed);
        }

        emit FeeComputed(id, deltaTick, fee);
        // Return dynamic fee override with the v4 override flag set.
        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, fee | 0x800000);
    }

    /// @notice Records the pool's observed tick after a swap.
    function _afterSwap(
        address,
        PoolKey calldata key,
        IPoolManager.SwapParams calldata,
        BalanceDelta,
        bytes calldata
    ) internal override returns (bytes4, int128) {
        PoolId id = key.toId();
        // Read and record the pool's actual observed tick from PoolManager state.
        (, int24 observedTick,,) = poolManager.getSlot0(id);
        lastTick[id] = observedTick;
        hasLastTick[id] = true;
        return (IHooks.afterSwap.selector, 0);
    }
}
