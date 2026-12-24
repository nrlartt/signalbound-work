// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import "@uniswap/v4-core/src/interfaces/IHooks.sol";
import "@uniswap/v4-core/src/types/PoolKey.sol";
import "@uniswap/v4-core/src/types/PoolId.sol";
import "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import "@uniswap/v4-core/src/libraries/Hooks.sol";
import "@uniswap/v4-periphery/src/utils/BaseHook.sol";

contract AzimuthCapHook is BaseHook {
    uint64 public immutable epochLen;
    uint256 public immutable epochCap;

    mapping(PoolId => mapping(uint256 => uint256)) public epochVolume;

    error EpochCapExceeded(uint256 epoch, uint256 currentVolume, uint256 swapAmount, uint256 cap);
    event VolumeRecorded(PoolId indexed poolId, uint256 indexed epoch, uint256 amount);

    constructor(IPoolManager _manager, uint64 _epochLen, uint256 _epochCap) BaseHook(_manager) {
        require(_epochLen >= 60 && _epochLen <= 86400, "epochLen must be 60..86400");
        require(_epochCap > 0, "epochCap must be > 0");
        epochLen = _epochLen;
        epochCap = _epochCap;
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
        PoolId id = PoolIdLibrary.toId(key);
        uint256 epoch = uint256(block.timestamp) / uint256(epochLen);

        uint256 absAmount =
            params.amountSpecified < 0
                ? uint256(-params.amountSpecified)
                : uint256(params.amountSpecified);

        uint256 current = epochVolume[id][epoch];
        if (current + absAmount > epochCap) {
            revert EpochCapExceeded(epoch, current, absAmount, epochCap);
        }

        epochVolume[id][epoch] = current + absAmount;
        emit VolumeRecorded(id, epoch, absAmount);

        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, 0);
    }
}
