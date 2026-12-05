// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/FeedTally.sol";

contract FeedTallyTest is Test {
    FeedTally public tally;
    address public owner;
    address public user;
    address public other;
    uint16 public constant BIRD = 1;
    uint32 public constant CAP = 100;

    function setUp() public {
        owner = makeAddr("owner");
        user = makeAddr("user");
        other = makeAddr("other");
        vm.deal(owner, 1 ether);
        vm.deal(user, 1 ether);
        vm.deal(other, 1 ether);
        vm.startPrank(owner);
        tally = new FeedTally();
        vm.stopPrank();
    }

    function testSetCapByOwner() public {
        vm.startPrank(owner);
        tally.setCap(2, 200);
        vm.stopPrank();
        assertEq(tally.caps(2), 200, "cap not set");
    }

    function testSetCapRevertsNotOwner() public {
        vm.startPrank(user);
        vm.expectRevert(abi.encodeWithSelector(FeedTally.NotOwner.selector));
        tally.setCap(2, 200);
        vm.stopPrank();
    }

    function testFeedZeroGramsReverts() public {
        vm.startPrank(user);
        vm.expectRevert(abi.encodeWithSelector(FeedTally.ZeroGrams.selector));
        tally.feed(BIRD, 0);
        vm.stopPrank();
    }

    function testFeedNoCapReverts() public {
        vm.startPrank(user);
        vm.expectRevert(abi.encodeWithSelector(FeedTally.NoCap.selector));
        tally.feed(999, 10);
        vm.stopPrank();
    }

    function testFeedUpToCap() public {
        vm.startPrank(owner);
        tally.setCap(BIRD, CAP);
        vm.stopPrank();

        vm.startPrank(user);
        tally.feed(BIRD, 50);
        tally.feed(BIRD, 50);
        vm.stopPrank();

        assertEq(tally.fedToday(BIRD), 100, "total should equal cap");
        assertEq(tally.remainingToday(BIRD), 0, "remaining should be zero");
    }

    function testFeedOverCapReverts() public {
        vm.startPrank(owner);
        tally.setCap(BIRD, CAP);
        vm.stopPrank();

        vm.startPrank(user);
        tally.feed(BIRD, 60);
        vm.expectRevert(abi.encodeWithSelector(FeedTally.CapExceeded.selector, 40));
        tally.feed(BIRD, 50);
        vm.stopPrank();
    }

    function testCapExceededReturnsRemaining() public {
        vm.startPrank(owner);
        tally.setCap(BIRD, CAP);
        vm.stopPrank();

        vm.startPrank(user);
        tally.feed(BIRD, 70);
        vm.expectRevert(abi.encodeWithSelector(FeedTally.CapExceeded.selector, 30));
        tally.feed(BIRD, 40);
        vm.stopPrank();
    }

    function testDayRolloverResetsTotal() public {
        vm.startPrank(owner);
        tally.setCap(BIRD, CAP);
        vm.stopPrank();

        vm.startPrank(user);
        tally.feed(BIRD, 100);
        vm.stopPrank();

        vm.warp(block.timestamp + 1 days);

        vm.startPrank(user);
        tally.feed(BIRD, 100);
        vm.stopPrank();

        assertEq(tally.fedToday(BIRD), 100, "should be able to feed again on new day");
    }

    function testFedOnReturnsDayTotal() public {
        vm.startPrank(owner);
        tally.setCap(BIRD, CAP);
        vm.stopPrank();

        vm.startPrank(user);
        tally.feed(BIRD, 30);
        vm.stopPrank();

        uint32 day = uint32(block.timestamp / 86400);
        assertEq(tally.fedOn(BIRD, day), 30, "fedOn should return today's total");
    }

    function testRemainingToday() public {
        vm.startPrank(owner);
        tally.setCap(BIRD, CAP);
        vm.stopPrank();

        vm.startPrank(user);
        tally.feed(BIRD, 25);
        vm.stopPrank();

        assertEq(tally.remainingToday(BIRD), 75, "remaining should be cap minus total");
    }

    function testTransferOwnershipRecordsPending() public {
        vm.startPrank(owner);
        tally.transferOwnership(other);
        vm.stopPrank();

        assertEq(tally.pendingOwner(), other, "pendingOwner should be set");
        assertEq(tally.owner(), owner, "old owner keeps control until acceptance");
    }

    function testTransferOwnershipRevertsNotOwner() public {
        vm.startPrank(user);
        vm.expectRevert(abi.encodeWithSelector(FeedTally.NotOwner.selector));
        tally.transferOwnership(other);
        vm.stopPrank();
    }

    function testAcceptOwnershipRevertsNotPending() public {
        vm.startPrank(other);
        vm.expectRevert(abi.encodeWithSelector(FeedTally.NotPending.selector));
        tally.acceptOwnership();
        vm.stopPrank();
    }

    function testTwoStepOwnershipHandover() public {
        vm.startPrank(owner);
        tally.transferOwnership(other);
        vm.stopPrank();

        vm.startPrank(other);
        tally.acceptOwnership();
        vm.stopPrank();

        assertEq(tally.owner(), other, "new owner should be the pending address");
        assertEq(tally.pendingOwner(), address(0), "pendingOwner should be cleared");
    }

    function testEventsEmitted() public {
        vm.startPrank(owner);
        vm.expectEmit(true, true, false, false);
        emit FeedTally.CapSet(BIRD, CAP);
        tally.setCap(BIRD, CAP);
        vm.stopPrank();

        vm.startPrank(user);
        vm.expectEmit(true, true, false, false);
        emit FeedTally.Fed(BIRD, uint32(block.timestamp / 86400), 10, user);
        tally.feed(BIRD, 10);
        vm.stopPrank();

        vm.startPrank(owner);
        vm.expectEmit(true, true, false, false);
        emit FeedTally.OwnershipTransferStarted(owner, other);
        tally.transferOwnership(other);
        vm.stopPrank();

        vm.startPrank(other);
        vm.expectEmit(true, true, false, false);
        emit FeedTally.OwnershipTransferred(owner, other);
        tally.acceptOwnership();
        vm.stopPrank();
    }

    function testSecondTransferOverwritesPending() public {
        vm.startPrank(owner);
        tally.transferOwnership(other);
        tally.transferOwnership(user);
        vm.stopPrank();

        assertEq(tally.pendingOwner(), user, "second transfer should overwrite pending");
    }

    function testNewOwnerCanSetCapAfterHandover() public {
        vm.startPrank(owner);
        tally.transferOwnership(other);
        vm.stopPrank();

        vm.startPrank(other);
        tally.acceptOwnership();
        tally.setCap(BIRD, CAP);
        vm.stopPrank();

        assertEq(tally.caps(BIRD), CAP, "new owner should be able to set cap");
    }

    function testOldOwnerCannotSetCapAfterHandover() public {
        vm.startPrank(owner);
        tally.transferOwnership(other);
        vm.stopPrank();

        vm.startPrank(other);
        tally.acceptOwnership();
        vm.stopPrank();

        vm.startPrank(owner);
        vm.expectRevert(abi.encodeWithSelector(FeedTally.NotOwner.selector));
        tally.setCap(BIRD, CAP);
        vm.stopPrank();
    }
}