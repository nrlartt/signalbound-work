// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Test} from "forge-std/Test.sol";
import {AlbedoTierFeeHook} from "../src/AlbedoTierFeeHook.sol";
import {IPoolManager} from "@uniswap/v4-core/src/interfaces/IPoolManager.sol";
import {PoolKey} from "@uniswap/v4-core/src/types/PoolKey.sol";
import {PoolId, PoolIdLibrary} from "@uniswap/v4-core/src/types/PoolId.sol";
import {Currency} from "@uniswap/v4-core/src/types/Currency.sol";
import {IHooks} from "@uniswap/v4-core/src/interfaces/IHooks.sol";
import {BaseHook} from "@uniswap/v4-periphery/src/utils/BaseHook.sol";

contract AlbedoTierFeeHookTest is Test {
    using PoolIdLibrary for PoolKey;

    AlbedoTierFeeHook hook;
    IPoolManager manager;
    address steward;
    address other;
    PoolKey keyA;
    PoolKey keyB;

    function setUp() public {
        manager = IPoolManager(makeAddr("manager"));
        steward = makeAddr("steward");
        other = makeAddr("other");
        hook = new AlbedoTierFeeHookHarness(manager, steward);

        keyA = PoolKey({
            currency0: Currency.wrap(address(0)),
            currency1: Currency.wrap(address(1)),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(address(hook))
        });

        keyB = PoolKey({
            currency0: Currency.wrap(address(2)),
            currency1: Currency.wrap(address(3)),
            fee: 3000,
            tickSpacing: 60,
            hooks: IHooks(address(hook))
        });
    }

    function _swap(PoolKey memory key, int256 amount) internal returns (uint24 fee) {
        vm.prank(address(manager));
        (, , fee) = hook.beforeSwap(address(this), key, IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: amount,
            sqrtPriceLimitX96: 0
        }), "");
    }

    function _swap(PoolKey memory key, int256 amount, uint160 sqrtPriceLimitX96) internal returns (uint24 fee) {
        vm.prank(address(manager));
        (, , fee) = hook.beforeSwap(address(this), key, IPoolManager.SwapParams({
            zeroForOne: true,
            amountSpecified: amount,
            sqrtPriceLimitX96: sqrtPriceLimitX96
        }), "");
    }

    function testLowTier() public {
        assertEq(_swap(keyA, 1 ether), 3000);
        assertEq(hook.dailyVolume(keyA.toId()), 1 ether);
    }

    function testMidTierAtThreshold() public {
        _swap(keyA, 10 ether);
        assertEq(_swap(keyA, 1 ether), 5000);
        assertEq(hook.dailyVolume(keyA.toId()), 11 ether);
    }

    function testHighTierAtThreshold() public {
        _swap(keyA, 100 ether);
        assertEq(_swap(keyA, 1 ether), 10000);
        assertEq(hook.dailyVolume(keyA.toId()), 101 ether);
    }

    function testCumulativeVolumeAcrossSwaps() public {
        _swap(keyA, 4 ether);
        _swap(keyA, 4 ether);
        assertEq(_swap(keyA, 4 ether), 5000);
        assertEq(hook.dailyVolume(keyA.toId()), 12 ether);
        assertEq(_swap(keyA, 1 ether), 5000);
    }

    function testExactOutputUsesAmountMagnitude() public {
        _swap(keyA, -10 ether);
        assertEq(_swap(keyA, 1 ether), 5000);
        assertEq(hook.dailyVolume(keyA.toId()), 11 ether);
    }

    function testPriceLimitDoesNotChangeNotional() public {
        uint160 price = uint160(2 << 96);
        _swap(keyA, 5 ether, price);
        assertEq(hook.dailyVolume(keyA.toId()), 5 ether);
        assertEq(_swap(keyA, 1 ether, price), 3000);
    }

    function testDayRolloverResetsVolume() public {
        _swap(keyA, 100 ether);
        assertEq(_swap(keyA, 1 ether), 10000);

        vm.warp(block.timestamp + 1 days);
        assertEq(_swap(keyA, 1 ether), 3000);
        assertEq(hook.dailyVolume(keyA.toId()), 1 ether);
        assertEq(hook.lastDay(keyA.toId()), block.timestamp / hook.SECONDS_PER_DAY());
    }

    function testPerPoolIsolation() public {
        _swap(keyA, 100 ether);
        assertEq(_swap(keyA, 1 ether), 10000);
        assertEq(_swap(keyB, 1 ether), 3000);
        assertEq(hook.dailyVolume(keyA.toId()), 101 ether);
        assertEq(hook.dailyVolume(keyB.toId()), 1 ether);
    }

    function testStewardCanUpdateThresholds() public {
        vm.startPrank(steward);
        hook.setThresholds(5 ether, 50 ether);
        vm.stopPrank();

        assertEq(hook.tier1Threshold(), 5 ether);
        assertEq(hook.tier2Threshold(), 50 ether);
        _swap(keyA, 5 ether);
        assertEq(_swap(keyA, 1 ether), 5000);
    }

    function testStewardCanUpdateTierFees() public {
        vm.startPrank(steward);
        hook.setTierFees(1000, 2000, 3000);
        vm.stopPrank();

        assertEq(hook.tierFeeLow(), 1000);
        assertEq(hook.tierFeeMid(), 2000);
        assertEq(hook.tierFeeHigh(), 3000);
        assertEq(_swap(keyA, 1 ether), 1000);
    }

    function testStewardCanTransferStewardship() public {
        vm.prank(steward);
        vm.expectEmit(true, true, false, true);
        emit AlbedoTierFeeHook.StewardChanged(steward, other);
        hook.setSteward(other);

        assertEq(hook.steward(), other);
        vm.prank(steward);
        vm.expectRevert(AlbedoTierFeeHook.NotSteward.selector);
        hook.setThresholds(1 ether, 2 ether);
    }

    function testNonStewardCannotConfigure() public {
        vm.prank(other);
        vm.expectRevert(AlbedoTierFeeHook.NotSteward.selector);
        hook.setThresholds(1 ether, 2 ether);

        vm.prank(other);
        vm.expectRevert(AlbedoTierFeeHook.NotSteward.selector);
        hook.setTierFees(1, 2, 3);

        vm.prank(other);
        vm.expectRevert(AlbedoTierFeeHook.NotSteward.selector);
        hook.setSteward(other);
    }

    function testInvalidThresholds() public {
        vm.startPrank(steward);
        vm.expectRevert(AlbedoTierFeeHook.InvalidThresholds.selector);
        hook.setThresholds(0, 10 ether);

        vm.expectRevert(AlbedoTierFeeHook.InvalidThresholds.selector);
        hook.setThresholds(10 ether, 10 ether);

        vm.expectRevert(AlbedoTierFeeHook.InvalidThresholds.selector);
        hook.setThresholds(20 ether, 10 ether);
        vm.stopPrank();
    }

    function testInvalidFees() public {
        vm.startPrank(steward);
        vm.expectRevert(AlbedoTierFeeHook.InvalidFee.selector);
        hook.setTierFees(1_000_001, 2, 3);

        vm.expectRevert(AlbedoTierFeeHook.InvalidFee.selector);
        hook.setTierFees(1, 1_000_001, 3);

        vm.expectRevert(AlbedoTierFeeHook.InvalidFee.selector);
        hook.setTierFees(1, 2, 1_000_001);
        vm.stopPrank();
    }

    function testMaxFeeAccepted() public {
        vm.prank(steward);
        hook.setTierFees(1_000_000, 1_000_000, 1_000_000);
        assertEq(_swap(keyA, 1 ether), 1_000_000);
    }

    function testThresholdEvents() public {
        vm.startPrank(steward);
        vm.expectEmit(false, false, false, true);
        emit AlbedoTierFeeHook.ThresholdsUpdated(5 ether, 50 ether);
        hook.setThresholds(5 ether, 50 ether);

        vm.expectEmit(false, false, false, true);
        emit AlbedoTierFeeHook.TierFeesUpdated(1000, 2000, 3000);
        hook.setTierFees(1000, 2000, 3000);
        vm.stopPrank();
    }

    function testFuzzVolume(uint256 amount) public {
        amount = bound(amount, 1, 1_000 ether);
        uint24 fee = _swap(keyA, int256(amount));
        assertTrue(fee == 3000 || fee == 5000 || fee == 10000);
        assertEq(hook.dailyVolume(keyA.toId()), amount);
    }

    function testFuzzExactOutputVolume(uint256 amount) public {
        amount = bound(amount, 1, 1_000 ether);
        uint24 fee = _swap(keyA, -int256(amount));
        assertTrue(fee == 3000 || fee == 5000 || fee == 10000);
        assertEq(hook.dailyVolume(keyA.toId()), amount);
    }
}

contract AlbedoTierFeeHookHarness is AlbedoTierFeeHook {
    constructor(IPoolManager poolManager, address steward_) AlbedoTierFeeHook(poolManager, steward_) {}

    function validateHookAddress(BaseHook) internal pure override {}
}
