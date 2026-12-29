// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/GalleryInspectionBoard.sol";

contract GalleryInspectionBoardTest is Test {
    GalleryInspectionBoard board;
    address inspector = makeAddr("inspector");
    address other = makeAddr("other");

    function setUp() public {
        board = new GalleryInspectionBoard(inspector);
    }

    function testInitialGalleriesAreOpen() public {
        for (uint8 i = 1; i <= 5; i++) {
            assertEq(uint256(board.statusOf(i)), uint256(GalleryInspectionBoard.Status.Open));
            assertEq(board.noteOf(i).length, 0);
            assertEq(board.updatedAtOf(i), 0);
        }
        assertEq(board.openCount(), 5);
    }

    function testInspectorCanSetStatus() public {
        vm.prank(inspector);
        board.setStatus(2, GalleryInspectionBoard.Status.Restricted, bytes("wet floor"));

        assertEq(uint256(board.statusOf(2)), uint256(GalleryInspectionBoard.Status.Restricted));
        assertEq(string(board.noteOf(2)), "wet floor");
        assertEq(board.updatedAtOf(2), block.timestamp);
        assertEq(board.openCount(), 4);
    }

    function testNonInspectorCannotSetStatus() public {
        vm.prank(other);
        vm.expectRevert(abi.encodeWithSelector(GalleryInspectionBoard.NotInspector.selector, other));
        board.setStatus(1, GalleryInspectionBoard.Status.Closed, bytes(""));
    }

    function testInvalidGalleryReverts() public {
        vm.prank(inspector);
        vm.expectRevert(abi.encodeWithSelector(GalleryInspectionBoard.InvalidGallery.selector, 0));
        board.setStatus(0, GalleryInspectionBoard.Status.Open, bytes(""));
    }

    function testNoteTooLongReverts() public {
        bytes memory note = new bytes(81);
        vm.prank(inspector);
        vm.expectRevert(abi.encodeWithSelector(GalleryInspectionBoard.NoteTooLong.selector, 81, 80));
        board.setStatus(1, GalleryInspectionBoard.Status.Open, note);
    }

    function testStatusChangeEmitsEvent() public {
        vm.prank(inspector);
        vm.expectEmit(true, false, false, true);
        emit GalleryInspectionBoard.GalleryStatusChanged(1, GalleryInspectionBoard.Status.Closed, bytes("closed"), block.timestamp);
        board.setStatus(1, GalleryInspectionBoard.Status.Closed, bytes("closed"));
    }
}
