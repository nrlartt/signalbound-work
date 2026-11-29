// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/InspectionBook.sol";

contract InspectionBookTest is Test {
    InspectionBook public book;
    address public beekeeper;
    address public alice;
    address public bob;
    address public carol;

    function setUp() public {
        beekeeper = makeAddr("beekeeper");
        alice = makeAddr("alice");
        bob = makeAddr("bob");
        carol = makeAddr("carol");
        book = new InspectionBook(beekeeper);
        vm.prank(beekeeper);
        book.startSeason(uint64(block.timestamp + 10 days));
    }

    function test_BookAndRead() public {
        vm.prank(alice);
        book.book(1);
        assertEq(book.bookedBy(1), alice);
        assertEq(book.bookingsOf(alice), 1);
        assertEq(book.season(), 1);
        assertTrue(book.running());
    }

    function test_SecondMemberCannotTakeSameHive() public {
        vm.prank(alice);
        book.book(2);
        vm.prank(bob);
        vm.expectRevert(abi.encodeWithSelector(InspectionBook.HiveTaken.selector));
        book.book(2);
    }

    function test_ThirdBookingHitsMemberLimit() public {
        vm.prank(alice);
        book.book(1);
        vm.prank(alice);
        book.book(2);
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(InspectionBook.MemberLimit.selector));
        book.book(3);
    }

    function test_CancelOnlyByBooker() public {
        vm.prank(alice);
        book.book(3);
        vm.prank(bob);
        vm.expectRevert(abi.encodeWithSelector(InspectionBook.NotYours.selector));
        book.cancel(3);
        // The booking remains with alice
        assertEq(book.bookedBy(3), alice);
        assertEq(book.bookingsOf(alice), 1);
    }

    function test_BookAfterEndsAtReverts() public {
        vm.prank(beekeeper);
        book.endSeason();
        vm.warp(uint256(block.timestamp + 11 days));
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(InspectionBook.SeasonOver.selector));
        book.book(4);
    }

    function test_NewSeasonForgetsOldBookings() public {
        vm.prank(alice);
        book.book(5);
        assertEq(book.bookingsOf(alice), 1);
        vm.prank(beekeeper);
        book.endSeason();
        vm.warp(uint256(block.timestamp + 11 days));
        vm.prank(beekeeper);
        book.startSeason(uint64(block.timestamp + 10 days));
        assertEq(book.season(), 2);
        assertEq(book.bookingsOf(alice), 0);
        assertEq(book.bookedBy(5), address(0));
        // Alice can book the same hive again in the new season
        vm.prank(alice);
        book.book(5);
        assertEq(book.bookingsOf(alice), 1);
    }

    function test_OnlyBeekeeperStarts() public {
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(InspectionBook.NotBeekeeper.selector));
        book.startSeason(uint64(block.timestamp + 10 days));
    }

    function test_HiveZeroRejected() public {
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(InspectionBook.NoSuchHive.selector));
        book.book(0);
    }

    function test_HiveEightRejected() public {
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(InspectionBook.NoSuchHive.selector));
        book.book(8);
    }

    function test_BookOutOfRangeAfterSeasonOverRevertsNoSuchHive() public {
        vm.prank(beekeeper);
        book.endSeason();
        vm.warp(uint256(block.timestamp + 11 days));
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(InspectionBook.NoSuchHive.selector));
        book.book(0);
    }

    function test_CancelOutOfRangeWhenNotRunningRevertsNoSuchHive() public {
        vm.prank(beekeeper);
        book.endSeason();
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(InspectionBook.NoSuchHive.selector));
        book.cancel(0);
    }

    function test_CancelWhenNotRunningRevertsSeasonOver() public {
        vm.prank(beekeeper);
        book.endSeason();
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(InspectionBook.SeasonOver.selector));
        book.cancel(1);
    }

    function test_StartSeasonEndsAtEqualNowReverts() public {
        vm.prank(beekeeper);
        book.endSeason();
        vm.prank(beekeeper);
        vm.expectRevert(abi.encodeWithSelector(InspectionBook.SeasonOver.selector));
        book.startSeason(uint64(block.timestamp));
    }
}
