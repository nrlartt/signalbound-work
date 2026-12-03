// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/NameBoard.sol";

contract NameBoardTest is Test {
    NameBoard public nameBoard;
    bytes32 public constant NAME1 = bytes32("alice");
    bytes32 public constant NAME2 = bytes32("bob");
    bytes32 public constant NAME3 = bytes32("carol");
    address public constant ZERO = address(0);

    function setUp() public {
        nameBoard = new NameBoard();
    }

    function testClaimZeroNameReverts() public {
        vm.expectRevert(NameBoard.ZeroName.selector);
        nameBoard.claim(bytes32(0));
    }

    function testClaimTakenNameReverts() public {
        nameBoard.claim(NAME1);
        vm.expectRevert(NameBoard.Taken.selector);
        nameBoard.claim(NAME1);
    }

    function testClaimSetsOwnerAndCount() public {
        vm.expectEmit(true, true, false, true);
        emit NameBoard.Claimed(NAME1, address(this));
        nameBoard.claim(NAME1);
        assertEq(nameBoard.ownerOf(NAME1), address(this), "owner should be caller");
        assertEq(nameBoard.claimCount(address(this)), 1, "count should be 1");
    }

    function testTransferNotOwnerReverts() public {
        nameBoard.claim(NAME1);
        address other = makeAddr("other");
        vm.prank(other);
        vm.expectRevert(NameBoard.NotOwner.selector);
        nameBoard.transferName(NAME1, other);
    }

    function testTransferToZeroAddressReverts() public {
        nameBoard.claim(NAME1);
        vm.expectRevert(NameBoard.ZeroAddress.selector);
        nameBoard.transferName(NAME1, ZERO);
    }

    function testTransferMovesOwnershipAndCounts() public {
        address recipient = makeAddr("recipient");
        nameBoard.claim(NAME1);
        nameBoard.transferName(NAME1, recipient);
        assertEq(nameBoard.ownerOf(NAME1), recipient, "owner should be recipient");
        assertEq(nameBoard.claimCount(address(this)), 0, "sender count should be 0");
        assertEq(nameBoard.claimCount(recipient), 1, "recipient count should be 1");
    }

    function testRenounceNotOwnerReverts() public {
        nameBoard.claim(NAME1);
        address other = makeAddr("other");
        vm.prank(other);
        vm.expectRevert(NameBoard.NotOwner.selector);
        nameBoard.renounce(NAME1);
    }

    function testRenounceFreesName() public {
        nameBoard.claim(NAME1);
        nameBoard.renounce(NAME1);
        assertEq(nameBoard.ownerOf(NAME1), ZERO, "name should be free");
        assertEq(nameBoard.claimCount(address(this)), 0, "count should be 0");
    }

    function testReclaimRenouncedName() public {
        nameBoard.claim(NAME1);
        nameBoard.renounce(NAME1);
        assertEq(nameBoard.ownerOf(NAME1), ZERO, "name should be free after renounce");
        nameBoard.claim(NAME1);
        assertEq(nameBoard.ownerOf(NAME1), address(this), "name should be reclaimed");
        assertEq(nameBoard.claimCount(address(this)), 1, "count should be 1 after reclaim");
    }

    function testMultipleNamesCount() public {
        nameBoard.claim(NAME1);
        nameBoard.claim(NAME2);
        nameBoard.claim(NAME3);
        assertEq(nameBoard.claimCount(address(this)), 3, "count should be 3");
        nameBoard.transferName(NAME2, makeAddr("other"));
        assertEq(nameBoard.claimCount(address(this)), 2, "count should be 2 after transfer");
        nameBoard.renounce(NAME3);
        assertEq(nameBoard.claimCount(address(this)), 1, "count should be 1 after renounce");
    }

    function testOwnerOfFreeNameIsZero() public {
        assertEq(nameBoard.ownerOf(NAME1), ZERO, "free name owner should be zero");
    }
}