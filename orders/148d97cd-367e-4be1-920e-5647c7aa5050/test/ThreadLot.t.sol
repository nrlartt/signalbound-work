// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/ThreadLot.sol";

contract ThreadLotTest is Test {
    ThreadLot public threadLot;
    address public owner;
    address public other;
    bytes6 public colour;
    uint16 public metres;
    uint8 public ply;

    function setUp() public {
        threadLot = new ThreadLot();
        owner = makeAddr("owner");
        other = makeAddr("other");
        colour = bytes6(0x1234567890AB);
        metres = 100;
        ply = 4;
    }

    function testRegisterLotNumberingFromOne() public {
        vm.prank(owner);
        uint256 lot = threadLot.register(colour, metres, ply);
        assertEq(lot, 1, "first lot must be 1");
        assertEq(threadLot.lotCount(), 1, "lotCount must be 1");
    }

    function testRegisterSecondLotIncrements() public {
        vm.prank(owner);
        threadLot.register(colour, metres, ply);
        vm.prank(other);
        uint256 lot = threadLot.register(colour, metres, ply);
        assertEq(lot, 2, "second lot must be 2");
        assertEq(threadLot.lotCount(), 2, "lotCount must be 2");
    }

    function testRevertNoColour() public {
        vm.expectRevert(ThreadLot.NoColour.selector);
        vm.prank(owner);
        threadLot.register(bytes6(0), metres, ply);
    }

    function testRevertBadLengthZero() public {
        vm.expectRevert(abi.encodeWithSelector(ThreadLot.BadLength.selector, 0));
        vm.prank(owner);
        threadLot.register(colour, 0, ply);
    }

    function testRevertBadLengthOverMax() public {
        vm.expectRevert(abi.encodeWithSelector(ThreadLot.BadLength.selector, 2001));
        vm.prank(owner);
        threadLot.register(colour, 2001, ply);
    }

    function testRevertBadPlyBelowMin() public {
        vm.expectRevert(abi.encodeWithSelector(ThreadLot.BadPly.selector, 1));
        vm.prank(owner);
        threadLot.register(colour, metres, 1);
    }

    function testRevertBadPlyAboveMax() public {
        vm.expectRevert(abi.encodeWithSelector(ThreadLot.BadPly.selector, 13));
        vm.prank(owner);
        threadLot.register(colour, metres, 13);
    }

    function testRetireByRegistrant() public {
        vm.prank(owner);
        uint256 lot = threadLot.register(colour, metres, ply);
        vm.prank(owner);
        threadLot.retire(lot);
        (address registrant, uint256 registeredAt, bytes6 colourHex, uint16 m, uint8 p, bool retired) = threadLot.lotInfo(lot);
        assertEq(registrant, owner, "registrant mismatch");
        assertEq(colourHex, colour, "colour mismatch");
        assertEq(m, metres, "metres mismatch");
        assertEq(p, ply, "ply mismatch");
        assertTrue(retired, "lot must be retired");
    }

    function testRevertRetireNotRegistrant() public {
        vm.prank(owner);
        uint256 lot = threadLot.register(colour, metres, ply);
        vm.expectRevert(abi.encodeWithSelector(ThreadLot.NotRegistrant.selector, lot, other, owner));
        vm.prank(other);
        threadLot.retire(lot);
    }

    function testRevertRetireAlreadyRetired() public {
        vm.prank(owner);
        uint256 lot = threadLot.register(colour, metres, ply);
        vm.prank(owner);
        threadLot.retire(lot);
        vm.expectPartialRevert(ThreadLot.AlreadyRetired.selector);
        vm.prank(owner);
        threadLot.retire(lot);
    }

    function testRevertUnknownLotInfo() public {
        vm.expectPartialRevert(ThreadLot.UnknownLot.selector);
        threadLot.lotInfo(999);
    }

    function testRevertUnknownLotRetire() public {
        vm.expectPartialRevert(ThreadLot.UnknownLot.selector);
        threadLot.retire(999);
    }
}
