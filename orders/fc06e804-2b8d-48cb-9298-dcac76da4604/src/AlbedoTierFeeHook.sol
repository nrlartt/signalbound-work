// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {BeforeSwapDelta, BeforeSwapDeltaLibrary} from "@uniswap/v4-core/src/types/BeforeSwapDelta.sol";
import {Hooks} from "@uniswap/v4-core/src/libraries/Hooks.sol";

contract AlbedoTierFeeHook is BaseHook {
    using PoolIdLibrary for PoolKey;

    uint256 public constant MAX_LP_FEE = 1_000_000;
    uint256 public constant SECONDS_PER_DAY = 1 days;

    address public steward;
    uint256 public tier1Threshold;
    uint256 public tier2Threshold;
    uint24 public tierFeeLow;
    uint24 public tierFeeMid;
    uint24 public tierFeeHigh;

    mapping(PoolId => uint256) public dailyVolume;
    mapping(PoolId => uint256) public lastDay;

    error NotSteward();
    error InvalidThresholds();
    error InvalidFee();

    event StewardChanged(address indexed previousSteward, address indexed newSteward);
    event ThresholdsUpdated(uint256 tier1Threshold, uint256 tier2Threshold);
    event TierFeesUpdated(uint24 tierFeeLow, uint24 tierFeeMid, uint24 tierFeeHigh);

    constructor(IPoolManager poolManager, address steward_) BaseHook(poolManager) {
        steward = steward_;
        tier1Threshold = 10 ether;
        tier2Threshold = 100 ether;
        tierFeeLow = 3000;
        tierFeeMid = 5000;
        tierFeeHigh = 10000;
    }

    modifier onlySteward() {
        if (msg.sender != steward) revert NotSteward();
        _;
    }

    function getHookPermissions() public pure override returns (Hooks.Permissions memory p) {
        p.beforeSwap = true;
    }

    function setSteward(address newSteward) external onlySteward {
        emit StewardChanged(steward, newSteward);
        steward = newSteward;
    }

    function setThresholds(uint256 newTier1, uint256 newTier2) external onlySteward {
        if (newTier1 == 0 || newTier2 <= newTier1) revert InvalidThresholds();
        tier1Threshold = newTier1;
        tier2Threshold = newTier2;
        emit ThresholdsUpdated(newTier1, newTier2);
    }

    function setTierFees(uint24 newLow, uint24 newMid, uint24 newHigh) external onlySteward {
        if (newLow > MAX_LP_FEE || newMid > MAX_LP_FEE || newHigh > MAX_LP_FEE) revert InvalidFee();
        tierFeeLow = newLow;
        tierFeeMid = newMid;
        tierFeeHigh = newHigh;
        emit TierFeesUpdated(newLow, newMid, newHigh);
    }

    function _beforeSwap(
        address,
        PoolKey calldata key,
        IPoolManager.SwapParams calldata params,
        bytes calldata
    ) internal override returns (bytes4, BeforeSwapDelta, uint24) {
        PoolId poolId = key.toId();
        uint256 day = block.timestamp / SECONDS_PER_DAY;
        if (lastDay[poolId] != day) {
            lastDay[poolId] = day;
            dailyVolume[poolId] = 0;
        }

        uint256 amount = params.amountSpecified < 0
            ? uint256(-params.amountSpecified)
            : uint256(params.amountSpecified);

        // Notional is derived from the swap amount specified by the caller.
        // The hook does not receive an execution price in beforeSwap, so the
        // amount magnitude is the notional definition used for tiering.
        uint256 notional = amount;
        dailyVolume[poolId] += notional;

        uint24 fee;
        if (dailyVolume[poolId] >= tier2Threshold) {
            fee = tierFeeHigh;
        } else if (dailyVolume[poolId] >= tier1Threshold) {
            fee = tierFeeMid;
        } else {
            fee = tierFeeLow;
        }

        if (fee > MAX_LP_FEE) fee = uint24(MAX_LP_FEE);
        return (IHooks.beforeSwap.selector, BeforeSwapDeltaLibrary.ZERO_DELTA, fee);
    }
}