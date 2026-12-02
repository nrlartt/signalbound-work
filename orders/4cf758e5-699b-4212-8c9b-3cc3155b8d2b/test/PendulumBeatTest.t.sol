// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/PendulumBeat.sol";

contract PendulumBeatTest is Test {
    PendulumBeat public feed;
    address public timer = address(0x123);
    address public notTimer = address(0x456);
    uint32 public constant MAX_AGE = 60;
    uint16 public constant MAX_STEP = 100;

    function setUp() public {
        feed = new PendulumBeat(timer, MAX_AGE, MAX_STEP);
    }

    function testFirstPostAllowsAnyInRangePeriod() public {
        vm.prank(timer);
        feed.post(1000);
        (uint16 period, uint48 postedAt) = feed.latestBeat();
        assertEq(period, 1000);
        assertEq(uint256(postedAt), block.timestamp);
    }

    function testRevertBelowRange() public {
        vm.expectRevert(abi.encodeWithSelector(PendulumBeat.PeriodOutOfRange.selector, 799));
        vm.prank(timer);
        feed.post(799);
    }

    function testRevertAboveRange() public {
        vm.expectRevert(abi.encodeWithSelector(PendulumBeat.PeriodOutOfRange.selector, 1401));
        vm.prank(timer);
        feed.post(1401);
    }

    function testBoundary800Passes() public {
        vm.prank(timer);
        feed.post(800);
        assertEq(feed.periodTenths(), 800);
    }

    function testBoundary1400Passes() public {
        vm.prank(timer);
        feed.post(1400);
        assertEq(feed.periodTenths(), 1400);
    }

    function testOversizedStepReverts() public {
        vm.prank(timer);
        feed.post(1000);
        vm.expectRevert(abi.encodeWithSelector(PendulumBeat.StepTooLarge.selector, 101));
        vm.prank(timer);
        feed.post(1101);
    }

    function testStepEqualToCapPasses() public {
        vm.prank(timer);
        feed.post(1000);
        vm.prank(timer);
        feed.post(1100);
        assertEq(feed.periodTenths(), 1100);
    }

    function testNotTimerReverts() public {
        vm.expectRevert(PendulumBeat.NotTimer.selector);
        vm.prank(notTimer);
        feed.post(1000);
    }

    function testStaleAfterWarp() public {
        vm.prank(timer);
        feed.post(1000);
        vm.warp(block.timestamp + MAX_AGE + 1);
        vm.expectRevert(abi.encodeWithSelector(PendulumBeat.Stale.selector, uint256(block.timestamp - MAX_AGE - 1)));
        feed.latestBeat();
    }

    function testNoPostWhenEmpty() public {
        vm.expectRevert(PendulumBeat.NoPost.selector);
        feed.latestBeat();
    }

    function testInBeatTrueAtBounds() public {
        vm.prank(timer);
        feed.post(980);
        assertTrue(feed.inBeat());
        vm.prank(timer);
        feed.post(1020);
        assertTrue(feed.inBeat());
    }

    function testInBeatFalseJustOutsideBounds() public {
        vm.prank(timer);
        feed.post(979);
        assertFalse(feed.inBeat());
        vm.prank(timer);
        feed.post(1021);
        assertFalse(feed.inBeat());
    }
}