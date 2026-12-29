// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/CrewRoll.sol";
import "../src/ShiftBook.sol";

contract ShiftBookTest is Test {
    CrewRoll public roll;
    ShiftBook public book;
    address public a = makeAddr("a");
    address public b = makeAddr("b");
    address public c = makeAddr("c");

    function setUp() public {
        address[3] memory init = [a, b, c];
        roll = new CrewRoll(init);
        book = new ShiftBook(address(roll));
    }

    function testClaimAndCosign() public {
        vm.prank(a);
        uint256 id = book.claim(1, block.timestamp + 10);
        vm.prank(b);
        book.cosign(id);
        (, address claimer, uint256 segment, uint256 deadline, address cosigner, bool completed, bool open) = book.claims(id);
        assertEq(claimer, a);
        assertEq(segment, 1);
        assertEq(deadline, block.timestamp + 10);
        assertEq(cosigner, b);
        assertTrue(completed);
        assertFalse(open);
        assertEq(book.openClaimOf(a), 0);
    }

    function testTakeover() public {
        vm.prank(a);
        uint256 id = book.claim(1, block.timestamp + 1);
        vm.warp(block.timestamp + 2);
        vm.prank(b);
        book.takeover(id, block.timestamp + 5);
        (, address claimer, , uint256 deadline, , , bool open) = book.claims(id);
        assertEq(claimer, b);
        assertEq(deadline, block.timestamp + 5);
        assertTrue(open);
        assertEq(book.openClaimOf(a), 0);
        assertEq(book.openClaimOf(b), id);
    }

    function testForfeitOnLeave() public {
        vm.prank(a);
        uint256 id = book.claim(1, block.timestamp + 10);
        vm.prank(a);
        roll.leave();
        book.forfeitOnLeave(a);
        (, , , , , , bool open) = book.claims(id);
        assertFalse(open);
        assertEq(book.openClaimOf(a), 0);
    }

    function testOneOpenClaim() public {
        vm.prank(a);
        book.claim(1, block.timestamp + 10);
        vm.prank(a);
        vm.expectRevert(ShiftBook.AlreadyOpenClaim.selector);
        book.claim(2, block.timestamp + 10);
    }

    // F1: property/fuzz tests around co-signing

    function testFuzz_cosignByAnotherMemberCompletes(uint256 segment, uint40 deadlineOffset, uint8 cosignerIdx) public {
        uint256 deadline = block.timestamp + uint256(deadlineOffset) + 1;
        address[3] memory members = [a, b, c];
        address cosigner = members[bound(uint256(cosignerIdx), 1, 2)];

        vm.prank(a);
        uint256 id = book.claim(segment, deadline);

        vm.prank(cosigner);
        book.cosign(id);

        (, address claimer, uint256 storedSegment, uint256 storedDeadline, address storedCosigner, bool completed, bool open) = book.claims(id);
        assertEq(claimer, a);
        assertEq(storedSegment, segment);
        assertEq(storedDeadline, deadline);
        assertEq(storedCosigner, cosigner);
        assertTrue(completed);
        assertFalse(open);
        assertEq(book.openClaimOf(a), 0);
    }

    function testFuzz_cosignRejectsClaimer(uint256 segment, uint40 deadlineOffset) public {
        uint256 deadline = block.timestamp + uint256(deadlineOffset) + 1;
        vm.prank(a);
        uint256 id = book.claim(segment, deadline);

        vm.prank(a);
        vm.expectRevert(ShiftBook.CannotCosignOwn.selector);
        book.cosign(id);

        (, , , , , bool completed, bool open) = book.claims(id);
        assertFalse(completed);
        assertTrue(open);
        assertEq(book.openClaimOf(a), id);
    }

    // F1: property/fuzz tests around takeover

    function testFuzz_takeoverAfterDeadline(uint256 segment, uint40 deadline, uint40 warpExtra, uint40 newDeadlineOffset) public {
        uint256 dl = uint256(deadline) + 1;
        uint256 newTs = dl + uint256(warpExtra) + 1;
        uint256 newDl = newTs + uint256(newDeadlineOffset);

        vm.prank(a);
        uint256 id = book.claim(segment, dl);

        vm.warp(newTs);
        vm.prank(b);
        book.takeover(id, newDl);

        (, address claimer, uint256 storedSegment, uint256 storedDeadline, address cosigner, bool completed, bool open) = book.claims(id);
        assertEq(claimer, b);
        assertEq(storedSegment, segment);
        assertEq(storedDeadline, newDl);
        assertEq(cosigner, address(0));
        assertFalse(completed);
        assertTrue(open);
        assertEq(book.openClaimOf(a), 0);
        assertEq(book.openClaimOf(b), id);
    }

    function testFuzz_takeoverRejectedBeforeOrAtDeadline(uint256 segment, uint40 deadline, uint40 earlyOffset) public {
        uint256 dl = block.timestamp + uint256(deadline) + 2;
        uint256 early = bound(uint256(earlyOffset), 0, dl - block.timestamp);

        vm.prank(a);
        uint256 id = book.claim(segment, dl);

        vm.warp(block.timestamp + early);
        // block.timestamp is now <= dl
        vm.prank(b);
        vm.expectRevert(ShiftBook.DeadlineNotPassed.selector);
        book.takeover(id, dl + 10);

        (, address claimer, , , , , bool open) = book.claims(id);
        assertEq(claimer, a);
        assertTrue(open);
        assertEq(book.openClaimOf(a), id);
    }
}
