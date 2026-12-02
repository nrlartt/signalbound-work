// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/LayLog.sol";

contract LayLogTest is Test {
    LayLog public layLog;
    address public walker = address(0x1234);
    address public layerA = address(0x5678);
    address public layerB = address(0x9abc);
    address public stranger = address(0xdef0);

    function setUp() public {
        layLog = new LayLog(walker);
    }

    function test_add_and_close() public {
        vm.prank(walker);
        layLog.addRope(bytes32("rope1"), 24);
        assertEq(layLog.ropeCount(), 1);
        assertEq(layLog.markToRope(bytes32("rope1")), 1);

        vm.prank(layerA);
        layLog.close(1);
        assertEq(layLog.closeCount(1), 1);
        assertEq(layLog.closedBy(1), layerA);
        assertGt(layLog.lastClosed(1), 0);
    }

    function test_mark_taken() public {
        vm.prank(walker);
        layLog.addRope(bytes32("rope1"), 24);
        vm.expectRevert(abi.encodeWithSelector(LayLog.MarkTaken.selector));
        vm.prank(walker);
        layLog.addRope(bytes32("rope1"), 48);
    }

    function test_bad_interval() public {
        vm.expectRevert(abi.encodeWithSelector(LayLog.BadInterval.selector));
        vm.prank(walker);
        layLog.addRope(bytes32("rope1"), 0);
    }

    function test_bad_interval_too_large() public {
        vm.expectRevert(abi.encodeWithSelector(LayLog.BadInterval.selector));
        vm.prank(walker);
        layLog.addRope(bytes32("rope1"), 241);
    }

    function test_too_soon_reports_next() public {
        vm.prank(walker);
        layLog.addRope(bytes32("rope1"), 24);
        vm.prank(layerA);
        layLog.close(1);
        uint256 nextAt = layLog.lastClosed(1) + 24 hours;
        vm.warp(block.timestamp + 1 hours);
        vm.expectRevert(abi.encodeWithSelector(LayLog.TooSoon.selector, nextAt));
        vm.prank(layerA);
        layLog.close(1);
    }

    function test_retired_rope() public {
        vm.prank(walker);
        layLog.addRope(bytes32("rope1"), 24);
        vm.prank(layerA);
        layLog.close(1);
        vm.prank(walker);
        layLog.retire(1);
        vm.expectRevert(abi.encodeWithSelector(LayLog.Retired.selector));
        vm.prank(layerA);
        layLog.close(1);
    }

    function test_only_walker_retires() public {
        vm.prank(walker);
        layLog.addRope(bytes32("rope1"), 24);
        vm.expectRevert(abi.encodeWithSelector(LayLog.NotWalker.selector));
        vm.prank(stranger);
        layLog.retire(1);
    }

    function test_slack_after_six_intervals() public {
        vm.prank(walker);
        layLog.addRope(bytes32("rope1"), 10);
        assertFalse(layLog.slack(1));
        vm.warp(block.timestamp + 6 * 10 hours + 1 seconds);
        assertTrue(layLog.slack(1));
    }

    function test_unknown_rope() public {
        vm.expectRevert(abi.encodeWithSelector(LayLog.UnknownRope.selector));
        layLog.close(999);
    }

    function test_first_close_always_allowed() public {
        vm.prank(walker);
        layLog.addRope(bytes32("rope1"), 24);
        vm.prank(layerA);
        layLog.close(1);
        assertEq(layLog.closeCount(1), 1);
    }
}
