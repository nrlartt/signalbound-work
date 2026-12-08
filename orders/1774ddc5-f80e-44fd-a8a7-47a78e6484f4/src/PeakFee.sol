// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import "@uniswap/v4-core/src/interfaces/IHooks.sol";
import "@uniswap/v4-core/src/types/PoolKey.sol";
import "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import "@uniswap/v4-core/src/libraries/Hooks.sol";
import "@uniswap/v4-core/src/libraries/LPFeeLibrary.sol";
import "@uniswap/v4-periphery/src/utils/BaseHook.sol";

/**
 * @title PeakFee
 * @notice Uniswap v4 hook that applies a higher swap fee during peak hours.
 *
 * Dev note: this hook must only be used with pools created using the dynamic-fee
 * flag (LPFeeLibrary.DYNAMIC_FEE_FLAG). Static-fee pools are rejected with
 * NotDynamic.
 *
 * Peak windows (UTC): 07:00-09:59 and 16:00-18:59.
 * Peak fee: 5000 (0.50%). Off-peak fee: 500 (0.05%).
 * Each returned fee is combined with LPFeeLibrary.OVERRIDE_FEE_FLAG.
 */
contract PeakFee is BaseHook {
    error NotDynamic();

    constructor(IPoolManager pm) BaseHook(pm) {}

    /**
     * @notice Declares only beforeSwap; every other callback permission is false.
     */
    function getHookPermissions()
        public
        pure
        override
        returns (Hooks.Permissions memory p)
    {
        p.beforeSwap = true;
    }

    /**
     * @notice Reverts unless the pool key uses the dynamic-fee flag, then returns
     * the override fee for the current hour combined with OVERRIDE_FEE_FLAG.
     */
    function _beforeSwap(
        address sender,
        PoolKey calldata key,
        IPoolManager.SwapParams calldata params,
        bytes calldata /* hookData */
    )
        internal
        override
        returns (
            bytes4,
            BeforeSwapDelta,
            uint24 /* fee */
        )
    {
        if (key.fee != LPFeeLibrary.DYNAMIC_FEE_FLAG) {
            revert NotDynamic();
        }

        uint256 hour = (block.timestamp % 86400) / 3600;
        uint24 fee = _feeForHour(hour);

        return (
            IHooks.beforeSwap.selector,
            BeforeSwapDeltaLibrary.ZERO_DELTA,
            fee | LPFeeLibrary.OVERRIDE_FEE_FLAG
        );
    }

    /**
     * @notice Returns the plain fee (without OVERRIDE_FEE_FLAG) for a given
     * timestamp: peak fee during peak windows, off-peak otherwise.
     */
    function feeAt(uint256 timestamp) public view returns (uint24) {
        uint256 hour = (timestamp % 86400) / 3600;
        return _feeForHour(hour);
    }

    function _feeForHour(uint256 hour) internal pure returns (uint24) {
        bool peak = (hour >= 7 && hour < 10) || (hour >= 16 && hour < 19);
        return peak ? 5000 : 500;
    }
}