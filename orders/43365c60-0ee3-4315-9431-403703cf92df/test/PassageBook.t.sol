// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/PassageBook.sol";

contract PassageBookTest is Test {
    PassageBook public pb;
    bytes32 public constant BOAT = bytes32("SEAWOLF-1");

    function setUp() public {
        pb = new PassageBook();
    }

    function testBookHappyPath() public {
        uint32 start = uint32(block.timestamp + 1000);
        pb.book(BOAT, start, 30);
        assertEq(pb.count(), 1);

        (address booker, bytes32 boat, uint32 startUnix, uint16 durationMin, bool cancelled) = pb.record(1);
        assertEq(booker, address(this));
        assertEq(boat, BOAT);
        assertEq(startUnix, start);
        assertEq(durationMin, 30);
        assertFalse(cancelled);
    }

    function testBookZeroBoatReverts() public {
        vm.expectRevert(PassageBook.NoBoat.selector);
        pb.book(bytes32(0), uint32(block.timestamp + 1000), 30);
    }

    function testBookStartNotFutureReverts() public {
        vm.expectRevert(PassageBook.StartNotFuture.selector);
        pb.book(BOAT, uint32(block.timestamp), 30);
    }

    function testBookDurationTooShortReverts() public {
        vm.expectRevert(PassageBook.BadDuration.selector);
        pb.book(BOAT, uint32(block.timestamp + 1000), 14);
    }

    function testBookDurationTooLongReverts() public {
        vm.expectRevert(PassageBook.BadDuration.selector);
        pb.book(BOAT, uint32(block.timestamp + 1000), 91);
    }

    function testBookDurationBoundaries() public {
        uint32 start = uint32(block.timestamp + 1000);
        assertEq(pb.book(BOAT, start, 15), 1);
        assertEq(pb.book(bytes32("BOAT-2"), start, 90), 2);
        assertEq(pb.count(), 2);
    }

    function testCancelHappyPath() public {
        uint32 start = uint32(block.timestamp + 10000);
        pb.book(BOAT, start, 30);

        pb.cancel(1);
        assertEq(pb.count(), 0);

        (address booker, bytes32 boat, uint32 startUnix, uint16 durationMin, bool cancelled) = pb.record(1);
        assertEq(booker, address(this));
        assertEq(boat, BOAT);
        assertEq(startUnix, start);
        assertEq(durationMin, 30);
        assertTrue(cancelled);
    }

    function testCancelNotBookerReverts() public {
        uint32 start = uint32(block.timestamp + 10000);
        pb.book(BOAT, start, 30);
        address other = makeAddr("other");
        vm.prank(other);
        vm.expectRevert(PassageBook.NotBooker.selector);
        pb.cancel(1);
    }

    function testCancelAlreadyStartedReverts() public {
        uint32 start = uint32(block.timestamp + 1);
        pb.book(BOAT, start, 30);
        vm.warp(block.timestamp + 2);
        vm.expectRevert(PassageBook.AlreadyStarted.selector);
        pb.cancel(1);
    }

    function testCancelSecondCancelReverts() public {
        uint32 start = uint32(block.timestamp + 10000);
        pb.book(BOAT, start, 30);
        pb.cancel(1);
        vm.expectRevert(PassageBook.AlreadyCancelled.selector);
        pb.cancel(1);
    }

    function testIdsStartAtOneAndIncrement() public {
        uint32 start = uint32(block.timestamp + 1000);
        assertEq(pb.book(BOAT, start, 30), 1);
        assertEq(pb.book(bytes32("BOAT-2"), start, 45), 2);
        assertEq(pb.book(bytes32("BOAT-3"), start, 60), 3);
        assertEq(pb.count(), 3);
    }

    function testCountAfterCancel() public {
        uint32 start = uint32(block.timestamp + 10000);
        pb.book(BOAT, start, 30);
        pb.book(bytes32("BOAT-2"), start, 45);
        assertEq(pb.count(), 2);
        pb.cancel(1);
        assertEq(pb.count(), 1);
        pb.cancel(2);
        assertEq(pb.count(), 0);
    }

    function testRecordForCancelledPassage() public {
        uint32 start = uint32(block.timestamp + 10000);
        pb.book(BOAT, start, 30);
        pb.cancel(1);
        (address booker, bytes32 boat, uint32 startUnix, uint16 durationMin, bool cancelled) = pb.record(1);
        assertEq(booker, address(this));
        assertEq(boat, BOAT);
        assertEq(startUnix, start);
        assertEq(durationMin, 30);
        assertTrue(cancelled);
    }

    function testBookAndCancelMultiplePassages() public {
        uint32 start = uint32(block.timestamp + 10000);
        pb.book(BOAT, start, 30);
        pb.book(bytes32("BOAT-2"), start, 60);
        pb.cancel(1);
        assertEq(pb.count(), 1);
        (address booker, bytes32 boat, uint32 startUnix, uint16 durationMin, bool cancelled) = pb.record(2);
        assertEq(booker, address(this));
        assertEq(boat, bytes32("BOAT-2"));
        assertEq(startUnix, start);
        assertEq(durationMin, 60);
        assertFalse(cancelled);
    }
}
