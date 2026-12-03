// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/BatchRing.sol";

contract BatchRingTest is Test {
    BatchRing public ring;

    function setUp() public {
        ring = new BatchRing(4);
    }

    function test_push_and_read_newest() public {
        bytes32 h1 = bytes32(uint256(1));
        bytes32 h2 = bytes32(uint256(2));
        ring.push(h1);
        ring.push(h2);
        assertEq(ring.newest(), h2, "newest should be last pushed");
        assertEq(ring.at(0), h2, "age 0 is newest");
        assertEq(ring.at(1), h1, "age 1 is previous");
        assertEq(ring.count(), 2, "count should be 2");
        assertEq(ring.totalPushed(), 2, "totalPushed should be 2");
    }

    function test_age_ordering() public {
        bytes32[] memory hashes = new bytes32[](4);
        for (uint256 i = 0; i < 4; i++) {
            hashes[i] = bytes32(uint256(i + 1));
            ring.push(hashes[i]);
        }
        for (uint256 age = 0; age < 4; age++) {
            assertEq(ring.at(age), hashes[3 - age], "age ordering mismatch");
        }
        assertEq(ring.newest(), hashes[3], "newest mismatch");
        assertEq(ring.oldest(), hashes[0], "oldest mismatch");
    }

    function test_overwrite_after_full() public {
        bytes32[] memory hashes = new bytes32[](5);
        for (uint256 i = 0; i < 5; i++) {
            hashes[i] = bytes32(uint256(i + 1));
            ring.push(hashes[i]);
        }
        assertEq(ring.count(), 4, "count capped at size");
        assertEq(ring.totalPushed(), 5, "totalPushed counts all pushes");
        assertEq(ring.newest(), hashes[4], "newest is 5th push");
        assertEq(ring.oldest(), hashes[1], "oldest is 2nd push after wrap");
        assertFalse(ring.contains(hashes[0]), "first push forgotten");
        assertTrue(ring.contains(hashes[1]), "2nd push retained");
        assertTrue(ring.contains(hashes[4]), "5th push retained");
    }

    function test_oldest_moves_after_wrap() public {
        bytes32[] memory hashes = new bytes32[](6);
        for (uint256 i = 0; i < 4; i++) {
            hashes[i] = bytes32(uint256(i + 1));
            ring.push(hashes[i]);
        }
        assertEq(ring.oldest(), hashes[0], "oldest initially first push");
        ring.push(bytes32(uint256(5)));
        assertEq(ring.oldest(), hashes[1], "oldest moves to 2nd push after wrap");
        ring.push(bytes32(uint256(6)));
        assertEq(ring.oldest(), hashes[2], "oldest moves to 3rd push after second wrap");
    }

    function test_contains_forgets_overwritten() public {
        bytes32 h1 = bytes32(uint256(1));
        bytes32 h2 = bytes32(uint256(2));
        bytes32 h3 = bytes32(uint256(3));
        bytes32 h4 = bytes32(uint256(4));
        bytes32 h5 = bytes32(uint256(5));
        ring.push(h1);
        ring.push(h2);
        ring.push(h3);
        ring.push(h4);
        assertTrue(ring.contains(h1), "h1 retained before wrap");
        ring.push(h5);
        assertFalse(ring.contains(h1), "h1 forgotten after wrap");
        assertTrue(ring.contains(h2), "h2 retained");
        assertTrue(ring.contains(h5), "h5 retained");
    }

    function test_zero_hash() public {
        vm.expectRevert(abi.encodeWithSelector(BatchRing.ZeroHash.selector));
        ring.push(bytes32(0));
    }

    function test_bad_size_low_and_high() public {
        vm.expectRevert(abi.encodeWithSelector(BatchRing.BadSize.selector, uint8(1)));
        new BatchRing(1);

        vm.expectRevert(abi.encodeWithSelector(BatchRing.BadSize.selector, uint8(33)));
        new BatchRing(33);
    }

    function test_out_of_range() public {
        ring.push(bytes32(uint256(1)));
        vm.expectRevert(abi.encodeWithSelector(BatchRing.OutOfRange.selector, 1, 1));
        ring.at(1);
    }

    function test_empty_reverts() public {
        vm.expectRevert(abi.encodeWithSelector(BatchRing.Empty.selector));
        ring.newest();

        vm.expectRevert(abi.encodeWithSelector(BatchRing.Empty.selector));
        ring.oldest();
    }

    function test_total_counts_past_wrap() public {
        for (uint256 i = 0; i < 10; i++) {
            ring.push(bytes32(uint256(i + 1)));
        }
        assertEq(ring.count(), 4, "count stays at size after wrap");
        assertEq(ring.totalPushed(), 10, "totalPushed counts past wrap");
    }

    function test_seq_in_event() public {
        vm.expectEmit(true, true, false, true);
        emit BatchRing.Pushed(1, bytes32(uint256(7)), address(this));
        ring.push(bytes32(uint256(7)));

        vm.expectEmit(true, true, false, true);
        emit BatchRing.Pushed(2, bytes32(uint256(8)), address(this));
        ring.push(bytes32(uint256(8)));
    }
}
