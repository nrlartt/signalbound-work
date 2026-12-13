// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/SignalGauge.sol";

contract SignalGaugeTest is Test {
    SignalGauge public gauge;
    address public stationA = address(0x1111);
    address public stationB = address(0x2222);
    address public other = address(0x3333);
    uint32 public maxAge = 3600;
    uint16 public minSignal = 100;
    uint16 public maxImbalance = 50;

    function setUp() public {
        gauge = new SignalGauge(stationA, stationB, maxAge, minSignal, maxImbalance);
    }

    function test_up_when_both_fresh_and_strong() public {
        vm.prank(stationA);
        gauge.report(500);
        vm.prank(stationB);
        gauge.report(550);
        (bool up, uint16 weaker, bool lopsided, uint8 freshCount) = gauge.line();
        assertTrue(up, "up should be true");
        assertEq(weaker, 500, "weaker should be lower reading");
        assertEq(freshCount, 2, "both fresh");
        assertFalse(lopsided, "not lopsided");
    }

    function test_down_when_one_stale() public {
        vm.prank(stationA);
        gauge.report(500);
        vm.warp(block.timestamp + maxAge + 1);
        vm.prank(stationB);
        gauge.report(600);
        (bool up, , , uint8 freshCount) = gauge.line();
        assertFalse(up, "up should be false when one is stale");
        assertEq(freshCount, 1, "only one fresh");
    }

    function test_down_when_one_weak() public {
        vm.prank(stationA);
        gauge.report(50);
        vm.prank(stationB);
        gauge.report(600);
        (bool up, , , ) = gauge.line();
        assertFalse(up, "up should be false when one is below minSignal");
    }

    function test_min_signal_inclusive() public {
        vm.prank(stationA);
        gauge.report(100);
        vm.prank(stationB);
        gauge.report(100);
        (bool up, , , ) = gauge.line();
        assertTrue(up, "up should be true at exactly minSignal");
    }

    function test_weaker_reports_lower() public {
        vm.prank(stationA);
        gauge.report(300);
        vm.prank(stationB);
        gauge.report(700);
        (, uint16 weaker, , ) = gauge.line();
        assertEq(weaker, 300, "weaker should be 300");
    }

    function test_lopsided_over_imbalance() public {
        vm.prank(stationA);
        gauge.report(500);
        vm.prank(stationB);
        gauge.report(600);
        (bool up, , bool lopsided, ) = gauge.line();
        assertTrue(up, "both strong and fresh");
        assertTrue(lopsided, "difference 100 > maxImbalance 50");
    }

    function test_not_lopsided_at_imbalance() public {
        vm.prank(stationA);
        gauge.report(500);
        vm.prank(stationB);
        gauge.report(550);
        (bool up, , bool lopsided, ) = gauge.line();
        assertTrue(up, "both strong and fresh");
        assertFalse(lopsided, "difference 50 is not more than maxImbalance");
    }

    function test_no_reports_zero_fresh() public {
        vm.prank(stationA);
        gauge.report(500);
        vm.warp(block.timestamp + maxAge + 1);
        vm.prank(stationB);
        gauge.report(600);
        vm.warp(block.timestamp + maxAge + 1);
        (bool up, uint16 weaker, bool lopsided, uint8 freshCount) = gauge.line();
        assertFalse(up, "no reports means down");
        assertEq(weaker, 0, "weaker is 0 when none fresh");
        assertFalse(lopsided, "not lopsided with no fresh readings");
        assertEq(freshCount, 0, "zero fresh stations");
    }

    function test_require_up_reports_details() public {
        vm.prank(stationA);
        gauge.report(500);
        vm.warp(block.timestamp + maxAge + 1);
        vm.prank(stationB);
        gauge.report(600);
        vm.warp(block.timestamp + maxAge + 1);
        vm.expectRevert(abi.encodeWithSelector(SignalGauge.LineDown.selector, 0, 0));
        gauge.requireUp();
    }

    function test_not_station_reverts() public {
        vm.prank(other);
        vm.expectRevert(abi.encodeWithSelector(SignalGauge.NotStation.selector, other));
        gauge.report(500);
    }

    function test_bad_signal_1201() public {
        vm.prank(stationA);
        vm.expectRevert(abi.encodeWithSelector(SignalGauge.BadSignal.selector, 1201));
        gauge.report(1201);
    }
}
