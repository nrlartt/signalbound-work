// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {BalanceDelta} from "@uniswap/v4-core/src/types/BalanceDelta.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";

contract DripCadenceFeeHook is BaseHook {
    using PoolIdLibrary for PoolKey;

    error NotOwner();
    error FeeOutOfRange();

    uint24 public constant MAX_FEE = 1000000; // 100%

    uint24 public calmFee;
    uint24 public burstFee;
    uint256 public quietBlocks;

    address public owner;

    mapping(bytes32 => uint256) public lastSwapBlock;

    constructor(IPoolManager _poolManager, uint24 _calmFee, uint24 _burstFee, uint256 _quietBlocks) BaseHook(_poolManager) {
        if (_calmFee > MAX_FEE || _burstFee > MAX_FEE) revert FeeOutOfRange();
        if (_calmFee > _burstFee) revert FeeOutOfRange();
        owner = msg.sender;
        calmFee = _calmFee;
        burstFee = _burstFee;
        quietBlocks = _quietBlocks;
    }

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.beforeSwap = true;
    }

    function _beforeSwap(address, PoolKey calldata key, IPoolManager.SwapParams calldata, bytes calldata) internal override returns (bytes4, BeforeSwapDelta, uint24) {
        bytes32 pid = PoolId.unwrap(key.toId());
        uint256 prev = lastSwapBlock[pid];
        uint256 elapsed = prev == 0 ? type(uint256).max : block.number - prev;
        uint24 fee;
        if (quietBlocks == 0) {
            fee = burstFee;
        } else if (elapsed >= quietBlocks) {
            fee = calmFee;
        } else {
            uint256 span = burstFee - calmFee;
            uint256 ramp = span * (quietBlocks - elapsed) / quietBlocks;
            fee = uint24(calmFee + ramp);
            if (fee > MAX_FEE) fee = MAX_FEE;
        }
        lastSwapBlock[pid] = block.number;
        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, fee);
    }

    function setFees(uint24 _calmFee, uint24 _burstFee, uint256 _quietBlocks) external {
        if (msg.sender != owner) revert NotOwner();
        if (_calmFee > MAX_FEE || _burstFee > MAX_FEE) revert FeeOutOfRange();
        if (_calmFee > _burstFee) revert FeeOutOfRange();
        calmFee = _calmFee;
        burstFee = _burstFee;
        quietBlocks = _quietBlocks;
    }
}
