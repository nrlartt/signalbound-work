// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

contract FogSeasonCapHook is BaseHook {
    using PoolIdLibrary for PoolKey;

    address public immutable steward;
    uint256 public constant MIN_MAX_BLOCK_VOLUME = 1;
    uint256 public constant MAX_MAX_BLOCK_VOLUME = type(uint128).max;

    mapping(PoolId => uint256) public maxBlockVolume;
    mapping(PoolId => uint256) public cumulativeBlockVolume;
    mapping(PoolId => uint256) public lastVolumeBlock;

    error BlockVolumeCapExceeded(PoolId poolId, uint256 attempted, uint256 cap);
    error NotSteward();
    error InvalidMaxBlockVolume(uint256 value);

    event MaxBlockVolumeUpdated(PoolId indexed poolId, uint256 oldMax, uint256 newMax);

    constructor(IPoolManager _poolManager, address _steward) BaseHook(_poolManager) {
        steward = _steward;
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
        PoolId poolId = key.toId();
        uint256 cap = maxBlockVolume[poolId];
        if (cap == 0) {
            cap = MAX_MAX_BLOCK_VOLUME;
        }

        if (block.number != lastVolumeBlock[poolId]) {
            lastVolumeBlock[poolId] = block.number;
            cumulativeBlockVolume[poolId] = 0;
        }

        uint256 amount = params.amountSpecified < 0
            ? uint256(-params.amountSpecified)
            : uint256(params.amountSpecified);

        uint256 newCumulative = cumulativeBlockVolume[poolId] + amount;
        if (newCumulative > cap) {
            revert BlockVolumeCapExceeded(poolId, newCumulative, cap);
        }
        cumulativeBlockVolume[poolId] = newCumulative;

        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, 0);
    }

    function setMaxBlockVolume(PoolId poolId, uint256 newMax) external {
        if (msg.sender != steward) revert NotSteward();
        if (newMax < MIN_MAX_BLOCK_VOLUME || newMax > MAX_MAX_BLOCK_VOLUME) {
            revert InvalidMaxBlockVolume(newMax);
        }
        uint256 oldMax = maxBlockVolume[poolId];
        maxBlockVolume[poolId] = newMax;
        emit MaxBlockVolumeUpdated(poolId, oldMax, newMax);
    }
}
