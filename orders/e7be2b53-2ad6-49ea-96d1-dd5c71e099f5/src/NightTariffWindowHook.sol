// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";

contract NightTariffWindowHook is BaseHook {
    using PoolIdLibrary for PoolKey;

    address public immutable scheduler;

    struct DispatchWindow {
        uint64 startTs;
        uint64 endTs;
        bool active;
    }

    mapping(PoolId => DispatchWindow) public windows;
    mapping(PoolId => uint256) public windowSwaps;

    error NotScheduler();
    error OutsideDispatchWindow(PoolId id, uint64 ts);
    error InvalidWindow();

    event WindowConfigured(PoolId indexed id, uint64 startTs, uint64 endTs, bool active);
    event WindowSwapRecorded(PoolId indexed id, address indexed sender);

    constructor(IPoolManager _manager, address _scheduler) BaseHook(_manager) {
        require(_scheduler != address(0), "zero scheduler");
        scheduler = _scheduler;
    }

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.beforeSwap = true;
    }

    modifier onlyScheduler() {
        if (msg.sender != scheduler) revert NotScheduler();
        _;
    }

    function configureWindow(PoolId id, uint64 startTs, uint64 endTs, bool active) external onlyScheduler {
        if (active && startTs >= endTs) revert InvalidWindow();
        windows[id] = DispatchWindow({startTs: startTs, endTs: endTs, active: active});
        emit WindowConfigured(id, startTs, endTs, active);
    }

    function _beforeSwap(
        address sender,
        PoolKey calldata key,
        IPoolManager.SwapParams calldata,
        bytes calldata
    ) internal override returns (bytes4, BeforeSwapDelta, uint24) {
        PoolId id = key.toId();
        DispatchWindow memory w = windows[id];
        if (!w.active || block.timestamp < w.startTs || block.timestamp > w.endTs) {
            revert OutsideDispatchWindow(id, uint64(block.timestamp));
        }
        windowSwaps[id] += 1;
        emit WindowSwapRecorded(id, sender);
        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, 0);
    }
}
