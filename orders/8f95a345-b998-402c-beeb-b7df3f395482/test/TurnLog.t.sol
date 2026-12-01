// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/TurnLog.sol";

contract TurnLogTest is Test {
    TurnLog public subjectUnderTest;
    address public keeper = address(0x1234);
    address public member = address(0x5678);
    address public other = address(0x9ABC);

    function setUp() public {
        subjectUnderTest = new TurnLog(keeper);
    }

    function test_add_and_turn() public {
        vm.prank(keeper);
        uint256 wheel = subjectUnderTest.addWheel("main-wheel", 24);
        assertEq(wheel, 1);
        assertEq(subjectUnderTest.labels(1), bytes32("main-wheel"));
        assertEq(subjectUnderTest.turnEveryHours(1), 24);

        vm.prank(member);
        subjectUnderTest.turn(1);
        assertEq(subjectUnderTest.lastTurned(1), block.timestamp);
        assertEq(subjectUnderTest.turnCount(1), 1);
        assertEq(subjectUnderTest.turnedBy(1), member);
    }

    function test_label_taken() public {
        vm.prank(keeper);
        subjectUnderTest.addWheel("dup-label", 12);
        vm.expectRevert(abi.encodeWithSelector(TurnLog.LabelTaken.selector, bytes32("dup-label")));
        subjectUnderTest.addWheel("dup-label", 6);
    }

    function test_bad_interval() public {
        vm.prank(keeper);
        vm.expectRevert(abi.encodeWithSelector(TurnLog.BadInterval.selector, uint16(337)));
        subjectUnderTest.addWheel("bad-wheel", 337);
    }

    function test_too_soon_reports_next() public {
        vm.prank(keeper);
        uint256 wheel = subjectUnderTest.addWheel("fast-wheel", 1);

        vm.prank(member);
        subjectUnderTest.turn(wheel);
        uint256 firstTurn = block.timestamp;

        vm.warp(firstTurn + 30 minutes);
        vm.expectRevert(abi.encodeWithSelector(TurnLog.TooSoon.selector, firstTurn + 1 hours));
        subjectUnderTest.turn(wheel);
    }

    function test_never_turn_wheel() public {
        vm.prank(keeper);
        uint256 wheel = subjectUnderTest.addWheel("static-wheel", 0);

        vm.prank(member);
        vm.expectRevert(abi.encodeWithSelector(TurnLog.NeverTurn.selector, wheel));
        subjectUnderTest.turn(wheel);
    }

    function test_retired_wheel() public {
        vm.prank(keeper);
        uint256 wheel = subjectUnderTest.addWheel("retire-me", 24);
        vm.prank(member);
        subjectUnderTest.turn(wheel);

        vm.prank(keeper);
        subjectUnderTest.retire(wheel);

        vm.prank(member);
        vm.expectRevert(abi.encodeWithSelector(TurnLog.Retired.selector, wheel));
        subjectUnderTest.turn(wheel);
    }

    function test_only_keeper_retires() public {
        vm.prank(keeper);
        uint256 wheel = subjectUnderTest.addWheel("guard-wheel", 24);

        vm.prank(other);
        vm.expectRevert(abi.encodeWithSelector(TurnLog.NotKeeper.selector, other));
        subjectUnderTest.retire(wheel);
    }

    function test_overdue_after_double_interval() public {
        vm.prank(keeper);
        uint256 wheel = subjectUnderTest.addWheel("slow-wheel", 10);
        uint256 regTime = block.timestamp;

        // Not overdue yet (less than 2x interval since registration)
        vm.warp(regTime + 15 hours);
        assertFalse(subjectUnderTest.overdue(wheel));

        // Overdue after more than 2x interval since registration
        vm.warp(regTime + 25 hours);
        assertTrue(subjectUnderTest.overdue(wheel));
    }

    function test_unknown_wheel() public {
        vm.expectRevert(abi.encodeWithSelector(TurnLog.UnknownWheel.selector, uint256(999)));
        subjectUnderTest.turn(999);
    }
}