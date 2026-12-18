// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/DyeLotBook.sol";

contract DyeLotBookTest is Test {
    DyeLotBook public book;
    address public stranger;

    function setUp() public {
        book = new DyeLotBook();
        stranger = makeAddr("stranger");
    }

    function test_RecordAndRead() public {
        vm.warp(1_700_000_000);
        vm.expectEmit(true, false, false, true, address(book));
        emit DyeLotBook.LotRecorded(1, "madder", 500);
        book.recordLot("madder", "alum", 500);

        assertEq(book.lotCount(), 1);
        assertEq(book.lightfastCount(), 0);
        (string memory plant, string memory mordant, uint16 grams, uint64 brewedAt, bool lightfast) = book.lotOf(1);
        assertEq(keccak256(bytes(plant)), keccak256(bytes("madder")));
        assertEq(keccak256(bytes(mordant)), keccak256(bytes("alum")));
        assertEq(grams, 500);
        assertEq(brewedAt, 1_700_000_000);
        assertFalse(lightfast);
    }

    function test_MarkLightfastUpdatesCount() public {
        book.recordLot("weld", "alum", 300);
        book.recordLot("indigo", "iron", 1000);

        vm.expectEmit(true, false, false, true, address(book));
        emit DyeLotBook.LightfastMarked(2, true);
        book.flagLightfast(2, true);
        assertEq(book.lightfastCount(), 1);

        // marking the same state again does not double count
        book.flagLightfast(2, true);
        assertEq(book.lightfastCount(), 1);

        (, , , , bool one) = book.lotOf(1);
        (, , , , bool two) = book.lotOf(2);
        assertFalse(one);
        assertTrue(two);
    }

    function test_UnmarkingLowersCount() public {
        book.recordLot("walnut", "none", 200);
        book.flagLightfast(1, true);
        assertEq(book.lightfastCount(), 1);

        book.flagLightfast(1, false);
        assertEq(book.lightfastCount(), 0);
        (, , , , bool lightfast) = book.lotOf(1);
        assertFalse(lightfast);

        vm.expectRevert(DyeLotBook.NoSuchLot.selector);
        book.flagLightfast(9, true);
    }

    function test_StrangerRejected() public {
        book.recordLot("madder", "alum", 500);

        vm.prank(stranger);
        vm.expectRevert(DyeLotBook.NotMasterDyer.selector);
        book.recordLot("madder", "alum", 500);

        vm.prank(stranger);
        vm.expectRevert(DyeLotBook.NotMasterDyer.selector);
        book.flagLightfast(1, true);

        assertEq(book.lotCount(), 1);
        assertEq(book.lightfastCount(), 0);
    }
}
