// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";

contract CapSpreadFeeHook is BaseHook {
    using PoolIdLibrary for PoolKey;

    uint24 public constant MIN_BASE_FEE = 500;
    uint24 public constant MAX_BASE_FEE = 5000;
    uint24 public constant DEFAULT_BASE_FEE = 2500;
    uint24 public constant LARGE_SWAP_SURCHARGE = 1000;
    uint24 public constant MAX_FEE = 10000;
    uint24 public constant DYNAMIC_FEE_FLAG = 0x800000;
    uint24 public constant OVERRIDE_FEE_FLAG = 0x400000;
    uint256 public constant LARGE_SWAP_THRESHOLD = 5e18;

    address public owner;
    mapping(PoolId => bool) public recordedPools;
    mapping(PoolId => uint24) public poolBaseFee;

    uint24 public globalBaseFee = DEFAULT_BASE_FEE;

    event DynamicFeeQuoted(PoolId indexed poolId, uint24 fee);
    event BaseFeeUpdated(uint24 newBaseFee);

    error NotOwner();
    error FeeOutOfBounds();
    error NotDynamicFeePool();
    error PoolAlreadyRecorded();

    constructor(IPoolManager _poolManager) BaseHook(_poolManager) {
        owner = msg.sender;
    }

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.beforeInitialize = true;
        p.beforeSwap = true;
    }

    function setBaseFee(uint24 newBaseFee) external {
        if (msg.sender != owner) revert NotOwner();
        if (newBaseFee < MIN_BASE_FEE || newBaseFee > MAX_BASE_FEE) revert FeeOutOfBounds();
        globalBaseFee = newBaseFee;
        emit BaseFeeUpdated(newBaseFee);
    }

    function _beforeInitialize(address, PoolKey calldata key, uint160) internal override returns (bytes4) {
        if ((key.fee & DYNAMIC_FEE_FLAG) != DYNAMIC_FEE_FLAG) revert NotDynamicFeePool();
        PoolId id = key.toId();
        if (recordedPools[id]) revert PoolAlreadyRecorded();
        recordedPools[id] = true;
        poolBaseFee[id] = globalBaseFee;
        return IHooks.beforeInitialize.selector;
    }

    function _beforeSwap(address, PoolKey calldata key, IPoolManager.SwapParams calldata params, bytes calldata) internal override returns (bytes4, BeforeSwapDelta, uint24) {
        PoolId id = key.toId();
        uint24 base = globalBaseFee;
        uint24 fee = base;
        uint256 amt = params.amountSpecified < 0 ? uint256(-params.amountSpecified) : uint256(params.amountSpecified);
        if (amt > LARGE_SWAP_THRESHOLD) {
            fee = base + LARGE_SWAP_SURCHARGE;
            if (fee > MAX_FEE) {
                fee = MAX_FEE;
            }
        }
        uint24 quotedFee = fee | OVERRIDE_FEE_FLAG;
        emit DynamicFeeQuoted(id, quotedFee);
        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, quotedFee);
    }
}
