// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/SealRegistry.sol";

contract SealRegistryTest is Test {
    SealRegistry reg;
    address alice = makeAddr("alice");

    function setUp() public {
        reg = new SealRegistry();
    }

    function testAttest() public {
        vm.prank(alice);
        reg.attest(bytes32(uint256(1)), "label");
        (bool active, uint64 ts) = reg.verify(alice, bytes32(uint256(1)));
        assertTrue(active);
        assertEq(ts, uint64(block.timestamp));
    }

    function testRevoke() public {
        vm.prank(alice);
        reg.attest(bytes32(uint256(1)), "label");
        vm.prank(alice);
        reg.revoke(bytes32(uint256(1)));
        (bool active, ) = reg.verify(alice, bytes32(uint256(1)));
        assertFalse(active);
    }

    function testZeroHash() public {
        vm.expectRevert(SealRegistry.ZeroHash.selector);
        reg.attest(bytes32(0), "x");
    }

    function testAlreadyAttested() public {
        vm.prank(alice);
        reg.attest(bytes32(uint256(1)), "a");
        vm.prank(alice);
        vm.expectRevert(SealRegistry.AlreadyAttested.selector);
        reg.attest(bytes32(uint256(1)), "b");
    }

    function testNotActive() public {
        vm.prank(alice);
        vm.expectRevert(SealRegistry.NotActive.selector);
        reg.revoke(bytes32(uint256(1)));
    }

    function testOnlyAttesterRevoke() public {
        vm.prank(alice);
        reg.attest(bytes32(uint256(1)), "a");
        address bob = makeAddr("bob");
        vm.prank(bob);
        vm.expectRevert(SealRegistry.NotActive.selector);
        reg.revoke(bytes32(uint256(1)));
    }
}
