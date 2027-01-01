// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";

/// @title VolumeStepFeeHook
/// @notice Applies a dynamic LP fee based on the absolute specified swap amount.
contract VolumeStepFeeHook is BaseHook {
    /// @notice The v4 pool fee marker for dynamic LP fees.
    uint24 public constant DYNAMIC_FEE_FLAG = 0x800000;

    /// @notice The v4 beforeSwap return flag enabling an LP fee override.
    uint24 public constant OVERRIDE_FEE_FLAG = 0x400000;

    uint256 public constant SMALL_SWAP_LIMIT = 1e18;
    uint256 public constant MEDIUM_SWAP_LIMIT = 10e18;

    uint24 public constant SMALL_SWAP_FEE = 1500;
    uint24 public constant MEDIUM_SWAP_FEE = 3000;
    uint24 public constant LARGE_SWAP_FEE = 6000;
    uint24 public constant MAX_FEE = 10000;

    /// @notice Raised when a pool does not use the dynamic LP fee marker.
    error DynamicFeeRequired();

    /// @notice Records the raw specified amount magnitude and LP fee in pips.
    /// @param poolId Identifier of the pool receiving the fee override.
    /// @param sender Original swap caller supplied by the PoolManager.
    /// @param amount Absolute value of the specified swap amount.
    /// @param fee Applied LP fee in pips, excluding the override flag.
    event TierFeeApplied(
        PoolId indexed poolId,
        address indexed sender,
        uint256 amount,
        uint24 fee
    );

    constructor(IPoolManager manager) BaseHook(manager) {}

    /// @notice Enables only initialization validation and swap fee selection.
    function getHookPermissions()
        public
        pure
        override
        returns (Hooks.Permissions memory permissions)
    {
        permissions.beforeInitialize = true;
        permissions.beforeSwap = true;
    }

    /// @notice Returns the unflagged fee in pips for an absolute amount.
    function feeForAmount(uint256 amount) public pure returns (uint24) {
        uint24 fee;
        if (amount <= SMALL_SWAP_LIMIT) {
            fee = SMALL_SWAP_FEE;
        } else if (amount <= MEDIUM_SWAP_LIMIT) {
            fee = MEDIUM_SWAP_FEE;
        } else {
            fee = LARGE_SWAP_FEE;
        }

        return fee > MAX_FEE ? MAX_FEE : fee;
    }

    /// @dev The canonical dynamic pool fee field must equal the dynamic marker.
    function _beforeInitialize(
        address,
        PoolKey calldata key,
        uint160
    ) internal view override returns (bytes4) {
        if (key.fee != DYNAMIC_FEE_FLAG) revert DynamicFeeRequired();
        return IHooks.beforeInitialize.selector;
    }

    /// @dev Leaves swap accounting unchanged and overrides only the LP fee.
    function _beforeSwap(
        address sender,
        PoolKey calldata key,
        IPoolManager.SwapParams calldata params,
        bytes calldata
    ) internal override returns (bytes4, BeforeSwapDelta, uint24) {
        uint256 amount = _absoluteAmount(params.amountSpecified);
        uint24 fee = feeForAmount(amount);

        emit TierFeeApplied(PoolIdLibrary.toId(key), sender, amount, fee);

        return (
            IHooks.beforeSwap.selector,
            BeforeSwapDeltaLibrary.ZERO_DELTA,
            fee | OVERRIDE_FEE_FLAG
        );
    }

    /// @dev Offset before negation so the minimum signed integer is supported.
    function _absoluteAmount(int256 amountSpecified) private pure returns (uint256) {
        if (amountSpecified < 0) {
            return uint256(-(amountSpecified + 1)) + 1;
        }
        return uint256(amountSpecified);
    }
}
