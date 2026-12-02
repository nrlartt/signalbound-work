// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/DipLog.sol";

contract DipLogTest is Test {
    DipLog public dipLog;
    address public steward;
    address public worker1;
    address public worker2;

    function setUp() public {
        steward = makeAddr("steward");
        worker1 = makeAddr("worker1");
        worker2 = makeAddr("worker2");
        dipLog = new DipLog(steward);
    }

    function test_add_and_dip() public {
        vm.prank(steward);
        dipLog.addMould(bytes32("mould-A"), 24);

        assertEq(dipLog.mouldCount(), 1);
        assertEq(dipLog.marks(1), bytes32("mould-A"));
        assertEq(dipLog.intervals(1), 24);
        assertEq(dipLog.lastDipped(1), block.timestamp);
        assertEq(dipLog.dipCount(1), 0);
        assertEq(dipLog.dippedBy(1), address(0));

        vm.prank(worker1);
        dipLog.dip(1);

        assertEq(dipLog.dipCount(1), 1);
        assertEq(dipLog.dippedBy(1), worker1);
        assertEq(dipLog.lastDipped(1), block.timestamp);
    }

    function test_mark_taken() public {
        vm.prank(steward);
        dipLog.addMould(bytes32("mould-A"), 24);

        vm.expectRevert(abi.encodeWithSelector(DipLog.MarkTaken.selector, bytes32("mould-A")));
        vm.prank(steward);
        dipLog.addMould(bytes32("mould-A"), 48);
    }

    function test_bad_interval() public {
        vm.expectRevert(abi.encodeWithSelector(DipLog.BadInterval.selector, 0));
        vm.prank(steward);
        dipLog.addMould(bytes32("mould-A"), 0);

        vm.expectRevert(abi.encodeWithSelector(DipLog.BadInterval.selector, 181));
        vm.prank(steward);
        dipLog.addMould(bytes32("mould-B"), 181);
    }

    function test_too_soon_reports_next() public {
        vm.prank(steward);
        dipLog.addMould(bytes32("mould-A"), 24);

        vm.prank(worker1);
        dipLog.dip(1);

        uint256 nextAt = dipLog.lastDipped(1) + 24 hours;
        vm.warp(nextAt - 1);

        vm.expectRevert(abi.encodeWithSelector(DipLog.TooSoon.selector, nextAt));
        vm.prank(worker2);
        dipLog.dip(1);
    }

    function test_retired_mould() public {
        vm.prank(steward);
        dipLog.addMould(bytes32("mould-A"), 24);
        vm.prank(steward);
        dipLog.retire(1);

        vm.expectRevert(abi.encodeWithSelector(DipLog.Retired.selector, 1));
        vm.prank(worker1);
        dipLog.dip(1);
    }

    function test_only_steward_retires() public {
        vm.prank(steward);
        dipLog.addMould(bytes32("mould-A"), 24);

        vm.expectRevert(abi.encodeWithSelector(DipLog.NotSteward.selector, worker1));
        vm.prank(worker1);
        dipLog.retire(1);
    }

    function test_stale_after_quad_interval() public {
        vm.prank(steward);
        dipLog.addMould(bytes32("mould-A"), 24);

        assertFalse(dipLog.stale(1));

        uint256 threshold = dipLog.lastDipped(1) + 4 * 24 hours;
        vm.warp(threshold + 1);

        assertTrue(dipLog.stale(1));
    }

    function test_unknown_mould() public {
        vm.expectRevert(abi.encodeWithSelector(DipLog.UnknownMould.selector, 99));
        vm.prank(worker1);
        dipLog.dip(99);
    }

    function test_first_dip_always_allowed() public {
        vm.prank(steward);
        dipLog.addMould(bytes32("mould-A"), 24);

        // Immediately after registration, the first dip is allowed.
        vm.prank(worker1);
        dipLog.dip(1);

        assertEq(dipLog.dipCount(1), 1);
        assertEq(dipLog.dippedBy(1), worker1);
    }
}