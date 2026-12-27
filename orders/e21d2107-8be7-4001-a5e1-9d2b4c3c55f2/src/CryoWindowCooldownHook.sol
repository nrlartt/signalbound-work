// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

contract CryoWindowCooldownHook is BaseHook {
    using PoolIdLibrary for PoolKey;

    uint256 public constant MIN_COOLDOWN_BLOCKS_LOWER_BOUND = 1;
    uint256 public constant MIN_COOLDOWN_BLOCKS_UPPER_BOUND = 1000;

    address public immutable steward;
    uint256 public minCooldownBlocks;

    mapping(PoolId => mapping(address => uint256)) public lastSwapBlock;

    error NotSteward();
    error InvalidCooldownBounds();
    error SwapCooldownActive(address sender, uint256 lastBlock, uint256 currentBlock);

    event MinCooldownBlocksUpdated(uint256 oldMinCooldownBlocks, uint256 newMinCooldownBlocks);

    constructor(IPoolManager _poolManager, address _steward, uint256 _minCooldownBlocks)
        BaseHook(_poolManager)
    {
        if (_steward == address(0)) revert NotSteward();
        if (
            _minCooldownBlocks < MIN_COOLDOWN_BLOCKS_LOWER_BOUND
                || _minCooldownBlocks > MIN_COOLDOWN_BLOCKS_UPPER_BOUND
        ) {
            revert InvalidCooldownBounds();
        }
        steward = _steward;
        minCooldownBlocks = _minCooldownBlocks;
    }

    function getHookPermissions() public pure override returns (Hooks.Permissions memory permissions) {
        permissions.beforeSwap = true;
    }

    function setMinCooldownBlocks(uint256 newMinCooldownBlocks) external {
        if (msg.sender != steward) revert NotSteward();
        if (
            newMinCooldownBlocks < MIN_COOLDOWN_BLOCKS_LOWER_BOUND
                || newMinCooldownBlocks > MIN_COOLDOWN_BLOCKS_UPPER_BOUND
        ) {
            revert InvalidCooldownBounds();
        }
        uint256 oldMinCooldownBlocks = minCooldownBlocks;
        minCooldownBlocks = newMinCooldownBlocks;
        emit MinCooldownBlocksUpdated(oldMinCooldownBlocks, newMinCooldownBlocks);
    }

    function _beforeSwap(
        address sender,
        PoolKey calldata key,
        IPoolManager.SwapParams calldata,
        bytes calldata
    ) internal override returns (bytes4, BeforeSwapDelta, uint24) {
        PoolId poolId = key.toId();
        uint256 lastBlock = lastSwapBlock[poolId][sender];
        if (lastBlock != 0 && block.number - lastBlock < minCooldownBlocks) {
            revert SwapCooldownActive(sender, lastBlock, block.number);
        }
        lastSwapBlock[poolId][sender] = block.number;
        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, 0);
    }
}
