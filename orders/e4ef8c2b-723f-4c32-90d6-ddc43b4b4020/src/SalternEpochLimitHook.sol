// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";

contract SalternEpochLimitHook is BaseHook {
    using PoolIdLibrary for PoolKey;

    uint256 public immutable epochLengthBlocks;
    uint256 public immutable maxSwapsPerEpoch;

    struct EpochState {
        uint256 epoch;
        uint256 count;
    }

    mapping(bytes32 => EpochState) public poolEpochState;

    error EpochSwapCapReached();

    constructor(IPoolManager _poolManager, uint256 _epochLengthBlocks, uint256 _maxSwapsPerEpoch)
        BaseHook(_poolManager)
    {
        epochLengthBlocks = _epochLengthBlocks;
        maxSwapsPerEpoch = _maxSwapsPerEpoch;
    }

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.beforeSwap = true;
    }

    function _beforeSwap(
        address,
        PoolKey calldata key,
        IPoolManager.SwapParams calldata,
        bytes calldata
    ) internal override returns (bytes4, BeforeSwapDelta, uint24) {
        bytes32 pid = PoolId.unwrap(key.toId());
        EpochState storage st = poolEpochState[pid];
        uint256 currentEpoch = block.number / epochLengthBlocks;
        if (st.epoch != currentEpoch) {
            st.epoch = currentEpoch;
            st.count = 0;
        }
        if (st.count >= maxSwapsPerEpoch) {
            revert EpochSwapCapReached();
        }
        st.count += 1;
        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, 0);
    }
}
