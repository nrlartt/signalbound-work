import "forge-std/Test.sol";

import {SignalBook} from "../src/SignalBook.sol";

contract SignalBookTest is Test {
    SignalBook public book;
    address public owner;
    address public user;

    function setUp() public {
        owner = makeAddr("owner");
        user = makeAddr("user");
        vm.prank(owner);
        book = new SignalBook();
    }

    function test_post_stores_entry() public {
        vm.expectEmit(true, true, false, true);
        emit SignalBook.Posted(1, user, "Hello, Cindervale!");

        vm.prank(user);
        book.post("Hello, Cindervale!");

        (address author, string memory message) = book.entryOf(1);
        assertEq(author, user);
        assertEq(message, "Hello, Cindervale!");
        assertEq(book.entryCount(), 1);
    }

    function test_post_twice_increments_id() public {
        vm.prank(user);
        book.post("First entry");
        vm.prank(user);
        book.post("Second entry");

        assertEq(book.entryCount(), 2);

        (address author1, string memory message1) = book.entryOf(1);
        assertEq(author1, user);
        assertEq(message1, "First entry");

        (address author2, string memory message2) = book.entryOf(2);
        assertEq(author2, user);
        assertEq(message2, "Second entry");
    }

    function test_empty_message_reverts() public {
        vm.prank(user);
        vm.expectRevert(abi.encodeWithSelector(SignalBook.EmptyMessage.selector));
        book.post("");
    }

    function test_too_long_message_reverts() public {
        bytes memory longMessageBytes = new bytes(141);
        for (uint256 i = 0; i < 141; i++) {
            longMessageBytes[i] = bytes1(uint8(97));
        }
        string memory longMessage = string(longMessageBytes);

        vm.prank(user);
        vm.expectRevert(abi.encodeWithSelector(SignalBook.MessageTooLong.selector));
        book.post(longMessage);
    }

    function test_pause_blocks_post_and_unpause_allows() public {
        vm.prank(owner);
        book.setPaused(true);
        assertTrue(book.paused());

        vm.prank(user);
        vm.expectRevert(abi.encodeWithSelector(SignalBook.IsPaused.selector));
        book.post("Blocked entry");

        vm.prank(owner);
        book.setPaused(false);
        assertFalse(book.paused());

        vm.expectEmit(true, true, false, true);
        emit SignalBook.Posted(1, user, "After unpause");

        vm.prank(user);
        book.post("After unpause");
        assertEq(book.entryCount(), 1);
    }

    function test_only_owner_removes() public {
        vm.prank(user);
        book.post("Removable entry");

        vm.prank(user);
        vm.expectRevert(abi.encodeWithSelector(SignalBook.NotOwner.selector));
        book.remove(1);
    }

    function test_remove_clears_entry() public {
        vm.prank(user);
        book.post("To be removed");

        vm.expectEmit(true, true, false, true);
        emit SignalBook.Removed(1, owner);

        vm.prank(owner);
        book.remove(1);

        (address author, string memory message) = book.entryOf(1);
        assertEq(author, address(0));
        assertEq(message, "");
        assertEq(book.entryCount(), 1);
    }
}