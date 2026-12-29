// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {BalanceDelta} from "@uniswap/v4-core/src/types/BalanceDelta.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

contract FourSixSplitHook is BaseHook {
    using PoolIdLibrary for PoolKey;

    uint256 public immutable decayBlocks;
    int256 public constant DEAD_BAND = 1e18;
    uint24 public constant FEE_LOW = 4000;
    uint24 public constant FEE_MID = 5000;
    uint24 public constant FEE_HIGH = 6000;

    mapping(bytes32 => int256) public imbalance;
    mapping(bytes32 => uint256) public lastBlock;

    constructor(IPoolManager manager, uint256 _decayBlocks) BaseHook(manager) {
        decayBlocks = _decayBlocks;
    }

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.beforeSwap = true;
    }

    function _beforeSwap(
        address,
        PoolKey calldata key,
        IPoolManager.SwapParams calldata params,
        bytes calldata
    ) internal override returns (bytes4, BeforeSwapDelta, uint24) {
        bytes32 pid = PoolId.unwrap(key.toId());

        uint256 lb = lastBlock[pid];
        if (lb != 0 && block.number > lb) {
            uint256 elapsed = block.number - lb;
            uint256 shifts = elapsed / decayBlocks;
            if (shifts > 0) {
                imbalance[pid] = imbalance[pid] >> shifts;
            }
        }
        lastBlock[pid] = block.number;

        int256 cur = imbalance[pid];
        int256 delta;
        if (params.amountSpecified < 0) {
            delta = params.zeroForOne ? -params.amountSpecified : params.amountSpecified;
        } else {
            delta = params.zeroForOne ? params.amountSpecified : -params.amountSpecified;
        }

        uint24 fee;
        int256 acur = cur >= 0 ? cur : -cur;
        if (acur <= DEAD_BAND) {
            fee = FEE_MID;
        } else {
            int256 next = cur + delta;
            int256 anext = next >= 0 ? next : -next;
            bool deepens = (cur > 0 && next > 0 && anext > acur) || (cur < 0 && next < 0 && anext > acur);
            fee = deepens ? FEE_HIGH : FEE_LOW;
        }

        imbalance[pid] = cur + delta;
        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, fee);
    }
}
