// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/CoilLayer.sol";

contract CoilLayerTest is Test {
    CoilLayer public layer;
    bytes32 public constant HASH_A = bytes32(uint256(1));
    bytes32 public constant HASH_B = bytes32(uint256(2));
    address public alice = address(0x1234);
    address public bob = address(0x5678);

    function setUp() public {
        layer = new CoilLayer();
        vm.prank(alice);
        layer.file(HASH_A, 1, 10);
    }

    function testFileHappyPath() public {
        assertEq(layer.coilCount(), 1);
        assertEq(layer.coilIdByHash(HASH_A), 1);
        (address filer, uint256 time, bytes32 hash, uint8 lay, uint16 fathoms, uint256 notes) = layer.entry(1);
        assertEq(filer, alice);
        assertEq(hash, HASH_A);
        assertEq(lay, 1);
        assertEq(fathoms, 10);
        assertEq(notes, 0);
        assertTrue(time > 0);
    }

    function testFileEmptyHashReverts() public {
        vm.expectRevert(abi.encodeWithSelector(CoilLayer.EmptyHash.selector));
        layer.file(bytes32(0), 1, 10);
    }

    function testFileBadLayReverts() public {
        vm.expectRevert(abi.encodeWithSelector(CoilLayer.BadLay.selector));
        layer.file(HASH_B, 5, 10);
    }

    function testFileBadLengthTooShortReverts() public {
        vm.expectRevert(abi.encodeWithSelector(CoilLayer.BadLength.selector));
        layer.file(HASH_B, 1, 2);
    }

    function testFileBadLengthTooLongReverts() public {
        vm.expectRevert(abi.encodeWithSelector(CoilLayer.BadLength.selector));
        layer.file(HASH_B, 2, 181);
    }

    function testFileAlreadyFiledReverts() public {
        vm.expectRevert(abi.encodeWithSelector(CoilLayer.AlreadyFiled.selector));
        vm.prank(bob);
        layer.file(HASH_A, 2, 20);
    }

    function testNoteHappyPath() public {
        vm.prank(bob);
        layer.note(1);
        assertEq(layer.total(), 1);
        (,,,,, uint256 notes) = layer.entry(1);
        assertEq(notes, 1);
    }

    function testNoteUnknownCoilReverts() public {
        vm.expectRevert(abi.encodeWithSelector(CoilLayer.UnknownCoil.selector));
        layer.note(999);
    }

    function testNoteCountsMultipleNotes() public {
        vm.prank(bob);
        layer.note(1);
        layer.note(1);
        layer.note(1);
        assertEq(layer.total(), 3);
        (,,,,, uint256 notes) = layer.entry(1);
        assertEq(notes, 3);
    }

    function testTotalStartsAtZero() public {
        CoilLayer fresh = new CoilLayer();
        assertEq(fresh.total(), 0);
    }

    function testIdentifiersBeginAtOne() public {
        assertEq(layer.coilCount(), 1);
        assertEq(layer.coilIdByHash(HASH_A), 1);
    }
}
