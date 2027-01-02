// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/CheckInBeacon.sol";

contract CheckInBeaconTest is Test {
    CheckInBeacon beacon;

    function setUp() public {
        beacon = new CheckInBeacon();
    }

    function test_FirstCheckIn() public {
        bytes32 note = keccak256("first");
        vm.expectEmit(true, false, false, true);
        emit CheckInBeacon.CheckedIn(address(this), 1, 1, note, uint64(block.timestamp));
        beacon.checkIn(note);

        (uint64 day, uint32 streak, uint32 best, uint64 total) = beacon.getStatus(address(this));
        assertEq(day, uint64(block.timestamp / 1 days));
        assertEq(streak, 1);
        assertEq(best, 1);
        assertEq(total, 1);
    }

    function test_SameDayRevert() public {
        beacon.checkIn(keccak256("a"));
        vm.expectRevert(CheckInBeacon.AlreadyCheckedInToday.selector);
        beacon.checkIn(keccak256("b"));
    }

    function test_ConsecutiveDayIncrement() public {
        beacon.checkIn(keccak256("a"));
        vm.warp(block.timestamp + 1 days);
        beacon.checkIn(keccak256("b"));
        (, uint32 streak, uint32 best, uint64 total) = beacon.getStatus(address(this));
        assertEq(streak, 2);
        assertEq(best, 2);
        assertEq(total, 2);
    }

    function test_SkippedDayReset() public {
        beacon.checkIn(keccak256("a"));
        vm.warp(block.timestamp + 2 days);
        beacon.checkIn(keccak256("b"));
        (, uint32 streak, uint32 best, uint64 total) = beacon.getStatus(address(this));
        assertEq(streak, 1);
        assertEq(best, 1);
        assertEq(total, 2);
    }

    function test_BestStreakPreservation() public {
        beacon.checkIn(keccak256("a"));
        vm.warp(block.timestamp + 1 days);
        beacon.checkIn(keccak256("b"));
        vm.warp(block.timestamp + 2 days);
        beacon.checkIn(keccak256("c"));
        (, uint32 streak, uint32 best, uint64 total) = beacon.getStatus(address(this));
        assertEq(streak, 1);
        assertEq(best, 2);
        assertEq(total, 3);
    }
}
