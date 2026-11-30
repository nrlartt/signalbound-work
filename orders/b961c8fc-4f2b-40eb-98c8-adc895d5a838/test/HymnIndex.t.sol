// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/HymnIndex.sol";

contract HymnIndexTest is Test {
    HymnIndex public index;

    function setUp() public {
        index = new HymnIndex();
    }

    function testAddTuneHappyPath() public {
        uint8[] memory metre = new uint8[](4);
        metre[0] = 8;
        metre[1] = 7;
        metre[2] = 8;
        metre[3] = 7;

        vm.prank(address(0x1234));
        uint256 n = index.addTune(bytes32(uint256(1)), metre);

        assertEq(n, 1);
        assertEq(index.tuneCount(), 1);
        assertEq(index.numberOf(bytes32(uint256(1))), 1);

        (address adder, uint256 time, bytes32 nameHash, uint8[] memory stored) = index.tuneOf(1);
        assertEq(adder, address(0x1234));
        assertEq(nameHash, bytes32(uint256(1)));
        assertEq(stored.length, 4);
        assertEq(stored[0], 8);
        assertEq(stored[1], 7);
        assertEq(stored[2], 8);
        assertEq(stored[3], 7);
        assertTrue(time > 0);
    }

    function testAddTuneNoName() public {
        uint8[] memory metre = new uint8[](2);
        metre[0] = 8;
        metre[1] = 7;

        vm.expectRevert(abi.encodeWithSelector(HymnIndex.NoName.selector));
        index.addTune(bytes32(0), metre);
    }

    function testAddTuneNoNameExactReason() public {
        uint8[] memory metre = new uint8[](2);
        metre[0] = 8;
        metre[1] = 7;

        vm.expectPartialRevert(HymnIndex.NoName.selector);
        index.addTune(bytes32(0), metre);
    }

    function testAddTuneBadLength() public {
        uint8[] memory metre = new uint8[](1);
        metre[0] = 8;

        vm.expectRevert(HymnIndex.BadLength.selector);
        index.addTune(bytes32(uint256(1)), metre);
    }

    function testAddTuneTooManyLines() public {
        uint8[] memory metre = new uint8[](9);
        for (uint256 i = 0; i < 9; i++) {
            metre[i] = 8;
        }

        vm.expectRevert(HymnIndex.BadLength.selector);
        index.addTune(bytes32(uint256(2)), metre);
    }

    function testAddTuneBadLine() public {
        uint8[] memory metre = new uint8[](3);
        metre[0] = 8;
        metre[1] = 3;
        metre[2] = 8;

        vm.expectRevert(abi.encodeWithSelector(HymnIndex.BadLine.selector, 1));
        index.addTune(bytes32(uint256(3)), metre);
    }

    function testAddTuneDuplicate() public {
        uint8[] memory metre = new uint8[](2);
        metre[0] = 8;
        metre[1] = 7;

        index.addTune(bytes32(uint256(4)), metre);

        vm.expectRevert(HymnIndex.Duplicate.selector);
        index.addTune(bytes32(uint256(4)), metre);
    }

    function testNumberOfAbsent() public {
        assertEq(index.numberOf(bytes32(uint256(999))), 0);
    }

    function testTuneOfUnknown() public {
        vm.expectRevert(HymnIndex.UnknownTune.selector);
        index.tuneOf(1);
    }

    function testTuneOfBeyondCount() public {
        uint8[] memory metre = new uint8[](2);
        metre[0] = 8;
        metre[1] = 7;

        index.addTune(bytes32(uint256(7)), metre);

        vm.expectRevert(HymnIndex.UnknownTune.selector);
        index.tuneOf(2);
    }

    function testMultipleTunes() public {
        uint8[] memory metre1 = new uint8[](2);
        metre1[0] = 8;
        metre1[1] = 7;

        uint8[] memory metre2 = new uint8[](3);
        metre2[0] = 6;
        metre2[1] = 6;
        metre2[2] = 6;

        index.addTune(bytes32(uint256(5)), metre1);
        index.addTune(bytes32(uint256(6)), metre2);

        assertEq(index.tuneCount(), 2);
        assertEq(index.numberOf(bytes32(uint256(5))), 1);
        assertEq(index.numberOf(bytes32(uint256(6))), 2);

        (address adder2, uint256 time2, bytes32 nameHash2, uint8[] memory stored2) = index.tuneOf(2);
        assertEq(adder2, address(this));
        assertEq(nameHash2, bytes32(uint256(6)));
        assertEq(stored2[0], 6);
        assertEq(stored2[1], 6);
        assertEq(stored2[2], 6);
        assertTrue(time2 > 0);
    }

    function testTuneCountStartsAtZero() public {
        assertEq(index.tuneCount(), 0);

        uint8[] memory metre = new uint8[](2);
        metre[0] = 8;
        metre[1] = 7;

        uint256 n = index.addTune(bytes32(uint256(8)), metre);

        assertEq(n, 1);
        assertEq(index.tuneCount(), 1);
    }
}