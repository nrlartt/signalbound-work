// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/LatchBox.sol";

contract LatchBoxTest is Test {
    LatchBox public latch;
    bytes32 public constant DIGEST = keccak256("my-secret-preimage");
    bytes32 public constant OTHER_DIGEST = keccak256("another-preimage");
    bytes public constant PREIMAGE = bytes("my-secret-preimage");

    function setUp() public {
        latch = new LatchBox();
    }

    function testSealHappyPath() public {
        uint256 openAt = block.timestamp + 1 days;
        vm.expectEmit(true, true, false, false);
        emit LatchBox.Sealed(1, address(this), DIGEST, uint40(openAt));
        uint256 id = latch.seal(DIGEST, uint40(openAt));

        assertEq(id, 1);
        assertEq(latch.noteCount(), 1);

        (address sealer, bytes32 digest, uint40 sealOpenAt, bool opened, address opener) = latch.note(1);
        assertEq(sealer, address(this));
        assertEq(digest, DIGEST);
        assertEq(uint256(sealOpenAt), openAt);
        assertFalse(opened);
        assertEq(opener, address(0));
    }

    function testSealEmptyDigestReverts() public {
        vm.expectRevert(LatchBox.EmptyDigest.selector);
        latch.seal(bytes32(0), uint40(block.timestamp + 1 days));
    }

    function testSealTooEarlyToSealReverts() public {
        vm.expectRevert(LatchBox.TooEarlyToSeal.selector);
        latch.seal(DIGEST, uint40(block.timestamp));
    }

    function testOpenNotYetReverts() public {
        uint256 id = latch.seal(DIGEST, uint40(block.timestamp + 1 days));
        vm.expectRevert(LatchBox.NotYet.selector);
        latch.open(id, PREIMAGE);
    }

    function testOpenAlreadyOpenReverts() public {
        uint256 id = latch.seal(DIGEST, uint40(block.timestamp + 1 days));
        vm.warp(block.timestamp + 1 days);
        latch.open(id, PREIMAGE);
        (,,, bool opened, address opener) = latch.note(id);
        assertTrue(opened);
        assertEq(opener, address(this));
        vm.expectRevert(LatchBox.AlreadyOpen.selector);
        latch.open(id, PREIMAGE);
    }

    function testOpenWrongPreimageReverts() public {
        uint256 id = latch.seal(DIGEST, uint40(block.timestamp + 1 days));
        vm.warp(block.timestamp + 1 days);
        vm.expectRevert(LatchBox.WrongPreimage.selector);
        latch.open(id, bytes("wrong-preimage"));
    }

    function testOpenUnknownNoteReverts() public {
        vm.warp(block.timestamp + 1 days);
        vm.expectRevert(LatchBox.UnknownNote.selector);
        latch.open(999, PREIMAGE);
    }

    function testOpenHappyPath() public {
        uint256 openAt = block.timestamp + 1 days;
        uint256 id = latch.seal(DIGEST, uint40(openAt));
        vm.warp(block.timestamp + 1 days);

        vm.expectEmit(true, true, false, false);
        emit LatchBox.Opened(id, address(this), PREIMAGE.length);
        latch.open(id, PREIMAGE);

        (address sealer, bytes32 digest, uint40 sealOpenAt, bool opened, address opener) = latch.note(1);
        assertTrue(opened);
        assertEq(opener, address(this));
        assertEq(digest, DIGEST);
        assertEq(uint256(sealOpenAt), openAt);
        assertEq(sealer, address(this));
    }

    function testSecondSealer() public {
        address other = makeAddr("other");
        uint256 id1 = latch.seal(DIGEST, uint40(block.timestamp + 1 days));
        vm.prank(other);
        uint256 id2 = latch.seal(OTHER_DIGEST, uint40(block.timestamp + 2 days));

        assertEq(id1, 1);
        assertEq(id2, 2);
        assertEq(latch.noteCount(), 2);

        (address sealer2, bytes32 digest2, , , ) = latch.note(2);
        assertEq(sealer2, other);
        assertEq(digest2, OTHER_DIGEST);
    }

    function testNoteReturnsZeroForUnknown() public {
        (address sealer, bytes32 digest, uint40 openAt, bool opened, address opener) = latch.note(999);
        assertEq(sealer, address(0));
        assertEq(digest, bytes32(0));
        assertEq(uint256(openAt), 0);
        assertFalse(opened);
        assertEq(opener, address(0));
    }

    function testNoteCountStartsAtZero() public {
        assertEq(latch.noteCount(), 0);
    }

    function testOpenExactOpenAtAllowed() public {
        uint256 openAt = block.timestamp + 1 days;
        uint256 id = latch.seal(DIGEST, uint40(openAt));
        vm.warp(openAt);
        latch.open(id, PREIMAGE);

        (,,, bool opened, address opener) = latch.note(1);
        assertTrue(opened);
        assertEq(opener, address(this));
    }
}