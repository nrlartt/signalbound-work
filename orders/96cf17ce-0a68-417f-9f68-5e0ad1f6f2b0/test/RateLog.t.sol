// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/RateLog.sol";

contract RateLogTest is Test {
    RateLog public rateLog;
    address public keeper = address(0x1234);
    address public regulator1 = address(0x5678);
    address public regulator2 = address(0x9ABC);
    bytes32 public constant MARK_A = bytes32("movement-a");
    bytes32 public constant MARK_B = bytes32("movement-b");

    function setUp() public {
        rateLog = new RateLog(keeper);
    }

    function test_add_and_rate() public {
        vm.prank(keeper);
        uint256 movement = rateLog.addMovement(MARK_A, 24);
        assertEq(movement, 1, "movement number should start at 1");

        (bytes32 mark, uint16 minHoursBetween, uint256 registeredAt, uint256 lastRated, uint256 count, address ratedBy, bool retired) = rateLog.movements(1);
        assertEq(registeredAt, block.timestamp, "registeredAt should be set");
        assertEq(lastRated, 0, "lastRated should be 0 before rating");
        assertEq(count, 0, "rateCount should be 0 before rating");
        assertEq(ratedBy, address(0), "ratedBy should be 0 before rating");
        assertFalse(retired, "movement should not be retired");

        vm.prank(regulator1);
        rateLog.rate(1);

        (mark, minHoursBetween, registeredAt, lastRated, count, ratedBy, retired) = rateLog.movements(1);
        assertEq(lastRated, block.timestamp, "lastRated should update on rating");
        assertEq(count, 1, "rateCount should be 1");
        assertEq(ratedBy, regulator1, "ratedBy should be the regulator");
        assertFalse(retired, "movement should not be retired");
    }

    function test_mark_taken() public {
        vm.prank(keeper);
        rateLog.addMovement(MARK_A, 24);
        vm.expectRevert(RateLog.MarkTaken.selector);
        vm.prank(keeper);
        rateLog.addMovement(MARK_A, 48);
    }

    function test_bad_interval() public {
        vm.prank(keeper);
        vm.expectRevert(RateLog.BadInterval.selector);
        rateLog.addMovement(MARK_A, 0);

        vm.prank(keeper);
        vm.expectRevert(RateLog.BadInterval.selector);
        rateLog.addMovement(MARK_B, 337);
    }

    function test_too_soon_reports_next() public {
        vm.prank(keeper);
        rateLog.addMovement(MARK_A, 24);

        vm.prank(regulator1);
        rateLog.rate(1);

        uint256 minIntervalSeconds = 24 * 3600;
        uint256 nextAt = block.timestamp + minIntervalSeconds;
        vm.warp(block.timestamp + 12 hours);
        vm.expectRevert(abi.encodeWithSelector(RateLog.TooSoon.selector, nextAt));
        vm.prank(regulator2);
        rateLog.rate(1);
    }

    function test_retired_movement() public {
        vm.prank(keeper);
        rateLog.addMovement(MARK_A, 24);
        vm.prank(keeper);
        rateLog.retire(1);

        vm.prank(regulator1);
        vm.expectRevert(RateLog.Retired.selector);
        rateLog.rate(1);
    }

    function test_only_keeper_retires() public {
        vm.prank(keeper);
        rateLog.addMovement(MARK_A, 24);
        vm.expectRevert(RateLog.NotKeeper.selector);
        vm.prank(regulator1);
        rateLog.retire(1);
    }

    function test_neglected_after_five_intervals() public {
        vm.prank(keeper);
        rateLog.addMovement(MARK_A, 24);

        assertFalse(rateLog.neglected(1), "not neglected right after registration");

        vm.warp(block.timestamp + 5 days + 1 seconds);
        assertTrue(rateLog.neglected(1), "should be neglected after 5 intervals since registration");

        vm.prank(regulator1);
        rateLog.rate(1);
        assertFalse(rateLog.neglected(1), "not neglected right after rating");
        vm.warp(block.timestamp + 5 days + 1 seconds);
        assertTrue(rateLog.neglected(1), "should be neglected after 5 intervals since last rating");
    }

    function test_unknown_movement() public {
        vm.expectRevert(RateLog.UnknownMovement.selector);
        rateLog.rate(999);
    }

    function test_first_rate_always_allowed() public {
        vm.prank(keeper);
        rateLog.addMovement(MARK_A, 24);

        vm.prank(regulator1);
        rateLog.rate(1);
        assertEq(rateLog.rateCount(1), 1, "first rating should succeed");
    }
}