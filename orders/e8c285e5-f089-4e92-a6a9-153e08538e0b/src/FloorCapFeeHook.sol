// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {BalanceDelta} from "@uniswap/v4-core/src/types/BalanceDelta.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import {LPFeeLibrary} from "@uniswap/v4-core/src/libraries/LPFeeLibrary.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

contract FloorCapFeeHook is BaseHook, Ownable {
    using PoolIdLibrary for PoolKey;

    uint24 public constant MIN_FEE = 500;
    uint24 public constant MAX_FEE = 5000;
    uint24 public constant DEFAULT_FEE = 3000;

    mapping(PoolId => uint24) public poolFees;

    event FeeApplied(PoolId indexed poolId, uint24 fee);
    error FeeOutOfBounds(uint24 fee);
    error NotDynamicFeePool();

    constructor(IPoolManager poolManager) BaseHook(poolManager) Ownable(msg.sender) {}

    function getHookPermissions() public pure override returns (Hooks.Permissions memory permissions) {
        permissions.beforeInitialize = true;
        permissions.beforeSwap = true;
    }

    function setPoolFee(PoolKey calldata key, uint24 fee) external onlyOwner {
        if (fee < MIN_FEE || fee > MAX_FEE) revert FeeOutOfBounds(fee);
        poolFees[key.toId()] = fee;
    }

    function getPoolFee(PoolKey calldata key) external view returns (uint24) {
        uint24 fee = poolFees[key.toId()];
        return fee == 0 ? DEFAULT_FEE : fee;
    }

    function _beforeInitialize(address, PoolKey calldata key, uint160) internal override returns (bytes4) {
        if (key.fee != LPFeeLibrary.DYNAMIC_FEE_FLAG) revert NotDynamicFeePool();
        return IHooks.beforeInitialize.selector;
    }

    function _beforeSwap(
        address,
        PoolKey calldata key,
        IPoolManager.SwapParams calldata,
        bytes calldata
    ) internal override returns (bytes4, BeforeSwapDelta, uint24) {
        PoolId poolId = key.toId();
        uint24 fee = poolFees[poolId];
        if (fee == 0) fee = DEFAULT_FEE;
        emit FeeApplied(poolId, fee);
        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, fee | LPFeeLibrary.OVERRIDE_FEE_FLAG);
    }
}
