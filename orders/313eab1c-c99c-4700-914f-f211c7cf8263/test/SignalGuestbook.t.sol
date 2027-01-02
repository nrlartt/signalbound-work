// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/SignalGuestbook.sol";

contract SignalGuestbookTest is Test {
    SignalGuestbook public guestbook;

    function setUp() public {
        guestbook = new SignalGuestbook();
    }

    function testPostNoteStoresCountTimestampAndEmits() public {
        address author = makeAddr("author");
        string memory message = "hello guestbook";

        vm.expectEmit(true, true, false, true);
        emit SignalGuestbook.NotePosted(1, author, message, uint64(block.timestamp));

        vm.prank(author);
        guestbook.postNote(message);

        assertEq(guestbook.noteCount(), 1);
        assertEq(guestbook.lastNote(author), uint64(block.timestamp));
    }

    function testEmptyMessageReverts() public {
        vm.expectRevert(SignalGuestbook.EmptyMessage.selector);
        guestbook.postNote("");
    }

    function testMessageTooLongReverts() public {
        bytes memory tooLong = new bytes(161);
        for (uint256 i = 0; i < 161; i++) {
            tooLong[i] = "a";
        }
        vm.expectRevert(SignalGuestbook.MessageTooLong.selector);
        guestbook.postNote(string(tooLong));
    }

    function testMaxLengthAccepted() public {
        bytes memory maxLength = new bytes(160);
        for (uint256 i = 0; i < 160; i++) {
            maxLength[i] = "a";
        }
        vm.prank(makeAddr("author"));
        guestbook.postNote(string(maxLength));
        assertEq(guestbook.noteCount(), 1);
    }

    function testMultipleNotesIncrement() public {
        address author = makeAddr("author");
        vm.startPrank(author);
        guestbook.postNote("first");
        guestbook.postNote("second");
        vm.stopPrank();
        assertEq(guestbook.noteCount(), 2);
    }
}
