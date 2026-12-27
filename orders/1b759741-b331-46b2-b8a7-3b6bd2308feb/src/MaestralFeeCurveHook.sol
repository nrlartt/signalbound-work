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
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";

contract MaestralFeeCurveHook is BaseHook {
    using PoolIdLibrary for PoolKey;

    uint256 public constant ALPHA = 2000; // 0.2 in 1e4
    uint256 public constant SCALE = 10000;

    address public steward;
    uint24 public baseFee;
    uint24 public maxFee;
    uint256 public multiple;

    struct PoolState {
        uint256 ewma;
        bool initialized;
    }
    mapping(bytes32 => PoolState) public poolStates;

    event EwmaUpdated(bytes32 indexed poolId, uint256 newEwma);
    event FeeOverride(bytes32 indexed poolId, uint24 fee);

    error NotSteward();

    constructor(IPoolManager manager, address _steward, uint24 _baseFee, uint24 _maxFee, uint256 _multiple) BaseHook(manager) {
        steward = _steward;
        baseFee = _baseFee;
        maxFee = _maxFee;
        multiple = _multiple;
    }

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.beforeSwap = true;
    }

    function _beforeSwap(address, PoolKey calldata key, IPoolManager.SwapParams calldata params, bytes calldata) internal override returns (bytes4, BeforeSwapDelta, uint24) {
        bytes32 pid = PoolId.unwrap(key.toId());
        uint256 size = params.amountSpecified < 0 ? uint256(-params.amountSpecified) : uint256(params.amountSpecified);
        PoolState storage st = poolStates[pid];
        uint256 ewma = st.initialized ? st.ewma : size;
        uint24 fee = baseFee;
        if (st.initialized && size > ewma * multiple / SCALE) {
            uint256 excess = size - ewma;
            uint256 step = (excess * (maxFee - baseFee)) / (ewma == 0 ? 1 : ewma);
            uint256 newFee = uint256(baseFee) + step;
            if (newFee > maxFee) newFee = maxFee;
            fee = uint24(newFee);
        }
        // update EWMA
        uint256 newEwma = (ALPHA * size + (SCALE - ALPHA) * ewma) / SCALE;
        st.ewma = newEwma;
        st.initialized = true;
        emit EwmaUpdated(pid, newEwma);
        emit FeeOverride(pid, fee);
        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, fee);
    }

    function setParams(uint24 _baseFee, uint24 _maxFee, uint256 _multiple) external {
        if (msg.sender != steward) revert NotSteward();
        baseFee = _baseFee;
        maxFee = _maxFee;
        multiple = _multiple;
    }
}
