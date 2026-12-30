// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/TerraceCareRoster.sol";

contract TerraceCareRosterTest is Test {
    TerraceCareRoster roster;
    address coord = makeAddr("coord");
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");

    function setUp() public {
        roster = new TerraceCareRoster(coord);
        vm.startPrank(coord);
        for (uint256 i = 1; i <= 12; i++) roster.registerSection(i);
        vm.stopPrank();
    }

    function testCapacity() public {
        vm.prank(coord);
        uint256 sid = roster.openShift(1, block.timestamp + 10 days, 1);
        vm.prank(alice);
        roster.joinShift(sid);
        vm.prank(bob);
        vm.expectRevert(TerraceCareRoster.CapacityFull.selector);
        roster.joinShift(sid);
    }

    function testTwoShiftRule() public {
        vm.prank(coord);
        uint256 s1 = roster.openShift(1, block.timestamp + 10 days, 8);
        vm.prank(coord);
        uint256 s2 = roster.openShift(2, block.timestamp + 10 days, 8);
        vm.prank(coord);
        uint256 s3 = roster.openShift(3, block.timestamp + 10 days, 8);
        vm.prank(alice);
        roster.joinShift(s1);
        vm.prank(alice);
        roster.joinShift(s2);
        vm.prank(alice);
        vm.expectRevert(TerraceCareRoster.TooManyUpcoming.selector);
        roster.joinShift(s3);
    }

    function testWithdrawalDeadline() public {
        vm.prank(coord);
        uint256 sid = roster.openShift(1, block.timestamp + 2 days, 8);
        vm.prank(alice);
        roster.joinShift(sid);
        vm.warp(block.timestamp + 2 days - 12 hours);
        vm.prank(alice);
        vm.expectRevert(TerraceCareRoster.WithdrawalDeadlinePassed.selector);
        roster.withdraw(sid);
    }

    function testCoordinatorOnly() public {
        vm.prank(alice);
        vm.expectRevert(TerraceCareRoster.NotCoordinator.selector);
        roster.registerSection(1);
    }

    function testClosePreventsJoin() public {
        vm.prank(coord);
        uint256 sid = roster.openShift(1, block.timestamp + 10 days, 8);
        vm.prank(coord);
        roster.closeShift(sid);
        vm.prank(alice);
        vm.expectRevert(TerraceCareRoster.ShiftClosedError.selector);
        roster.joinShift(sid);
    }
}
