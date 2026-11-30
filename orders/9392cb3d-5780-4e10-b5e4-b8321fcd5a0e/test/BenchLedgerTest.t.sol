// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/BenchLedger.sol";

contract BenchLedgerTest is Test {
    BenchLedger public ledger;
    address public warden;
    address public alice;
    address public bob;
    address public carol;

    function setUp() public {
        warden = makeAddr("warden");
        alice = makeAddr("alice");
        bob = makeAddr("bob");
        carol = makeAddr("carol");
        ledger = new BenchLedger(warden);
    }

    function testClaimAndRead() public {
        vm.prank(alice);
        ledger.claimStation(1);
        assertEq(ledger.occupant(1), alice);
        assertEq(ledger.stationOf(alice), 1);
        assertEq(ledger.freeCount(), 5);
    }

    function testBusyStationReverts() public {
        vm.prank(alice);
        ledger.claimStation(2);
        vm.prank(bob);
        vm.expectRevert(abi.encodeWithSelector(BenchLedger.StationBusy.selector));
        ledger.claimStation(2);
    }

    function testDoubleSeatReverts() public {
        vm.prank(alice);
        ledger.claimStation(3);
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(BenchLedger.AlreadySeated.selector));
        ledger.claimStation(4);
    }

    function testLeaveCreditsMinutes() public {
        vm.prank(alice);
        ledger.claimStation(1);
        vm.warp(block.timestamp + 90 minutes + 30 seconds);
        vm.prank(alice);
        ledger.leaveStation();
        assertEq(ledger.minutesOf(alice), 90);
        assertEq(ledger.stationOf(alice), 0);
        assertEq(ledger.occupant(1), address(0));
        assertEq(ledger.freeCount(), 6);
    }

    function testLeaveWithoutSeatReverts() public {
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(BenchLedger.NotSeated.selector));
        ledger.leaveStation();
    }

    function testWardenEvictsWithoutCredit() public {
        vm.prank(alice);
        ledger.claimStation(5);
        vm.warp(block.timestamp + 10 minutes);
        vm.prank(warden);
        ledger.evict(5);
        assertEq(ledger.minutesOf(alice), 0);
        assertEq(ledger.stationOf(alice), 0);
        assertEq(ledger.occupant(5), address(0));
    }

    function testStrangerCannotEvict() public {
        vm.prank(alice);
        ledger.claimStation(6);
        vm.prank(carol);
        vm.expectRevert(abi.encodeWithSelector(BenchLedger.NotWarden.selector));
        ledger.evict(6);
    }

    function testFreeCountTracksSeats() public {
        assertEq(ledger.freeCount(), 6);
        vm.prank(alice);
        ledger.claimStation(1);
        assertEq(ledger.freeCount(), 5);
        vm.prank(bob);
        ledger.claimStation(2);
        assertEq(ledger.freeCount(), 4);
        vm.prank(alice);
        ledger.leaveStation();
        assertEq(ledger.freeCount(), 5);
    }

    function testStationSevenRejected() public {
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(BenchLedger.NoStation.selector));
        ledger.claimStation(7);
    }
}