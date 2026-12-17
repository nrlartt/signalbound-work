// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/PressStatus.sol";

contract PressStatusTest is Test {
    PressStatus public press;
    address[] public reporters;
    address public stranger;
    uint32 public constant MAX_AGE = 100;

    function setUp() public {
        reporters = new address[](3);
        reporters[0] = makeAddr("reporter1");
        reporters[1] = makeAddr("reporter2");
        reporters[2] = makeAddr("reporter3");
        stranger = makeAddr("stranger");
        press = new PressStatus([reporters[0], reporters[1], reporters[2]], MAX_AGE);
    }

    function test_no_reports_offline() public {
        (bool online, uint8 freshReports, uint16 maxQueue) = press.status();
        assertFalse(online, "should be offline with no reports");
        assertEq(freshReports, 0, "should have zero fresh reports");
        assertEq(maxQueue, 0, "max queue should be zero");
    }

    function test_two_up_is_online() public {
        vm.prank(reporters[0]);
        press.report(true, 10);
        vm.prank(reporters[1]);
        press.report(true, 20);
        vm.prank(reporters[2]);
        press.report(false, 300);

        (bool online, uint8 freshReports, uint16 maxQueue) = press.status();
        assertTrue(online, "two up reports should be online");
        assertEq(freshReports, 3, "all three reports should be fresh");
        assertEq(maxQueue, 20, "max queue should be from up reports only");
    }

    function test_one_up_two_down_offline() public {
        vm.prank(reporters[0]);
        press.report(true, 5);
        vm.prank(reporters[1]);
        press.report(false, 10);
        vm.prank(reporters[2]);
        press.report(false, 15);

        (bool online, uint8 freshReports, uint16 maxQueue) = press.status();
        assertFalse(online, "only one up report should be offline");
        assertEq(freshReports, 3, "all three reports should be fresh");
        assertEq(maxQueue, 5, "max queue should be from the single up report");
    }

    function test_stale_reports_ignored() public {
        vm.prank(reporters[0]);
        press.report(true, 10);
        vm.prank(reporters[1]);
        press.report(true, 20);

        vm.warp(block.timestamp + MAX_AGE + 1);

        (bool online, uint8 freshReports, uint16 maxQueue) = press.status();
        assertFalse(online, "stale reports should be ignored");
        assertEq(freshReports, 0, "no fresh reports after warp");
        assertEq(maxQueue, 0, "max queue should be zero");
    }

    function test_max_queue_from_up_reports_only() public {
        vm.prank(reporters[0]);
        press.report(true, 100);
        vm.prank(reporters[1]);
        press.report(false, 400);
        vm.prank(reporters[2]);
        press.report(true, 250);

        (bool online, uint8 freshReports, uint16 maxQueue) = press.status();
        assertTrue(online, "two up reports should be online");
        assertEq(maxQueue, 250, "max queue should come from up reports only");
    }

    function test_require_online_reverts_offline() public {
        vm.expectRevert(abi.encodeWithSelector(PressStatus.PressOffline.selector, 0));
        press.requireOnline(100);
    }

    function test_require_online_reverts_queue_full() public {
        vm.prank(reporters[0]);
        press.report(true, 400);
        vm.prank(reporters[1]);
        press.report(true, 450);

        vm.expectRevert(abi.encodeWithSelector(PressStatus.QueueFull.selector, 450));
        press.requireOnline(300);
    }

    function test_stranger_cannot_report() public {
        vm.prank(stranger);
        vm.expectRevert(abi.encodeWithSelector(PressStatus.NotReporter.selector, stranger));
        press.report(true, 10);
    }

    function test_queue_too_long_reverts() public {
        vm.prank(reporters[0]);
        vm.expectRevert(abi.encodeWithSelector(PressStatus.QueueTooLong.selector, 501));
        press.report(true, 501);
    }

    function test_duplicate_reporters_revert() public {
        address[] memory bad = new address[](3);
        bad[0] = reporters[0];
        bad[1] = reporters[0];
        bad[2] = reporters[1];
        vm.expectRevert(abi.encodeWithSelector(PressStatus.DuplicateReporter.selector, reporters[0]));
        new PressStatus([bad[0], bad[1], bad[2]], MAX_AGE);
    }

    function test_zero_reporter_reverts() public {
        address[] memory bad = new address[](3);
        bad[0] = address(0);
        bad[1] = reporters[1];
        bad[2] = reporters[2];
        vm.expectRevert(PressStatus.ZeroReporter.selector);
        new PressStatus([bad[0], bad[1], bad[2]], MAX_AGE);
    }
}