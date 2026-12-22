// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import "@uniswap/v4-core/src/interfaces/IHooks.sol";
import "@uniswap/v4-core/src/types/PoolKey.sol";
import "@uniswap/v4-core/src/types/PoolId.sol";
import "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import "@uniswap/v4-core/src/libraries/Hooks.sol";
import "@uniswap/v4-periphery/src/utils/BaseHook.sol";

contract WaxDipCapHook is BaseHook {
    error SwapExceedsCap(uint256 absAmt, uint256 maxSwapWei);

    event CapCleared(PoolId indexed poolId, uint256 absAmt);

    mapping(PoolId => uint256) public cappedChecks;

    uint256 public immutable maxSwapWei;

    constructor(IPoolManager _manager, uint256 _maxSwapWei) BaseHook(_manager) {
        if (_maxSwapWei == 0) {
            revert SwapExceedsCap(0, 0);
        }
        maxSwapWei = _maxSwapWei;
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
        uint256 absAmt = params.amountSpecified < 0
            ? uint256(-params.amountSpecified)
            : uint256(params.amountSpecified);

        if (absAmt > maxSwapWei) {
            revert SwapExceedsCap(absAmt, maxSwapWei);
        }

        PoolId poolId = PoolIdLibrary.toId(key);
        cappedChecks[poolId] += 1;
        emit CapCleared(poolId, absAmt);

        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, 0);
    }
}