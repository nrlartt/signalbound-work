// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/CarvingAdoption.sol";

contract CarvingAdoptionTest is Test {
    CarvingAdoption public reg;
    address public trust = makeAddr("trust");
    address public alice = makeAddr("alice");
    address public bob = makeAddr("bob");
    address public carol = makeAddr("carol");

    function setUp() public {
        reg = new CarvingAdoption(trust);
        vm.prank(trust);
        reg.listCarving(3, bytes32("stone"));
    }

    function testConstructorSetsTrust() public {
        assertEq(reg.trust(), trust);
    }

    function testListOnlyTrust() public {
        vm.prank(alice);
        vm.expectRevert(CarvingAdoption.NotTrust.selector);
        reg.listCarving(1, bytes32("x"));
    }

    function testListEvent() public {
        vm.prank(trust);
        vm.expectEmit(true, false, false, true);
        emit CarvingAdoption.CarvingListed(1, 2, bytes32("label"));
        reg.listCarving(2, bytes32("label"));
    }

    function testInvalidLevelZero() public {
        vm.prank(trust);
        vm.expectRevert(CarvingAdoption.InvalidLevel.selector);
        reg.listCarving(0, bytes32("x"));
    }

    function testInvalidLevelEight() public {
        vm.prank(trust);
        vm.expectRevert(CarvingAdoption.InvalidLevel.selector);
        reg.listCarving(8, bytes32("x"));
    }

    function testAdopt() public {
        vm.prank(alice);
        reg.adopt(0);
        assertEq(reg.currentAdopter(0), alice);
    }

    function testAdoptEvent() public {
        vm.prank(alice);
        vm.expectEmit(true, true, false, true);
        emit CarvingAdoption.Adopted(0, alice, block.timestamp + 365 days);
        reg.adopt(0);
    }

    function testCannotAdoptAdopted() public {
        vm.prank(alice);
        reg.adopt(0);
        vm.prank(bob);
        vm.expectRevert(CarvingAdoption.AlreadyAdopted.selector);
        reg.adopt(0);
    }

    function testMaxThreeActive() public {
        vm.startPrank(trust);
        reg.listCarving(1, bytes32("a"));
        reg.listCarving(1, bytes32("b"));
        reg.listCarving(1, bytes32("c"));
        vm.stopPrank();

        vm.startPrank(alice);
        reg.adopt(0);
        reg.adopt(1);
        reg.adopt(2);
        vm.expectRevert(CarvingAdoption.TooManyActive.selector);
        reg.adopt(3);
        vm.stopPrank();
    }

    function testLapsedAdoptionDoesNotBlock() public {
        vm.startPrank(trust);
        reg.listCarving(1, bytes32("a"));
        reg.listCarving(1, bytes32("b"));
        reg.listCarving(1, bytes32("c"));
        reg.listCarving(1, bytes32("d"));
        vm.stopPrank();

        // Adopt carving 0 first, then advance time before adopting 1 and 2 so only 0 lapses.
        vm.prank(alice);
        reg.adopt(0);
        (, , , uint256 exp0, ) = reg.carvings(0);

        vm.warp(block.timestamp + 10 days);
        vm.startPrank(alice);
        reg.adopt(1);
        reg.adopt(2);
        vm.stopPrank();

        vm.warp(exp0 + 1);

        // Alice's adoption of carving 0 has lapsed; she should be able to adopt carving 3.
        vm.prank(alice);
        reg.adopt(3);
        assertEq(reg.currentAdopter(3), alice);
        assertEq(reg.activeAdoptions(alice), 3);
        assertEq(reg.currentAdopter(0), address(0));
    }

    function testLapsedAdoptionAllowsOwnReadopt() public {
        vm.startPrank(trust);
        reg.listCarving(1, bytes32("a"));
        reg.listCarving(1, bytes32("b"));
        reg.listCarving(1, bytes32("c"));
        vm.stopPrank();

        // Adopt carving 0 first, then advance time before adopting 1 and 2 so only 0 lapses.
        vm.prank(alice);
        reg.adopt(0);
        (, , , uint256 exp0, ) = reg.carvings(0);

        vm.warp(block.timestamp + 10 days);
        vm.startPrank(alice);
        reg.adopt(1);
        reg.adopt(2);
        vm.stopPrank();

        vm.warp(exp0 + 1);

        // Alice can re-adopt her own lapsed carving.
        vm.prank(alice);
        reg.adopt(0);
        assertEq(reg.currentAdopter(0), alice);
        assertEq(reg.activeAdoptions(alice), 3);
    }

    function testRenewFinal30() public {
        vm.prank(alice);
        reg.adopt(0);
        (, , , uint256 exp, ) = reg.carvings(0);
        vm.warp(exp - 10 days);
        vm.prank(alice);
        vm.expectEmit(true, true, false, true);
        emit CarvingAdoption.Renewed(0, alice, exp + 365 days);
        reg.renew(0);
        (, , , uint256 newExp, ) = reg.carvings(0);
        assertEq(newExp, exp + 365 days);
        assertEq(reg.currentAdopter(0), alice);
    }

    function testRenewAtExactWindowBoundary() public {
        vm.prank(alice);
        reg.adopt(0);
        (, , , uint256 exp, ) = reg.carvings(0);
        vm.warp(exp - 30 days);
        vm.prank(alice);
        reg.renew(0);
        (, , , uint256 newExp, ) = reg.carvings(0);
        assertEq(newExp, exp + 365 days);
    }

    function testRenewTooEarly() public {
        vm.prank(alice);
        reg.adopt(0);
        vm.prank(alice);
        vm.expectRevert(CarvingAdoption.NotInRenewalWindow.selector);
        reg.renew(0);
    }

    function testRenewAfterLapseReverts() public {
        vm.prank(alice);
        reg.adopt(0);
        (, , , uint256 exp, ) = reg.carvings(0);
        vm.warp(exp + 1);
        vm.prank(alice);
        vm.expectRevert(CarvingAdoption.NotInRenewalWindow.selector);
        reg.renew(0);
    }

    function testLapseAllowsAdoptByOther() public {
        vm.prank(alice);
        reg.adopt(0);
        (, , , uint256 exp, ) = reg.carvings(0);
        vm.warp(exp + 1);
        assertEq(reg.currentAdopter(0), address(0));
        vm.prank(bob);
        reg.adopt(0);
        assertEq(reg.currentAdopter(0), bob);
    }

    function testRenewNotAdopter() public {
        vm.prank(alice);
        reg.adopt(0);
        (, , , uint256 exp, ) = reg.carvings(0);
        vm.warp(exp - 5 days);
        vm.prank(bob);
        vm.expectRevert(CarvingAdoption.NotAdopter.selector);
        reg.renew(0);
    }

    function testCurrentAdopterZeroForUnlisted() public {
        assertEq(reg.currentAdopter(999), address(0));
    }

    function testCurrentAdopterZeroForUnadopted() public {
        assertEq(reg.currentAdopter(0), address(0));
    }

    function testAdoptUnlistedReverts() public {
        vm.prank(alice);
        vm.expectRevert(CarvingAdoption.CarvingNotFound.selector);
        reg.adopt(999);
    }

    function testRenewUnlistedReverts() public {
        vm.prank(alice);
        vm.expectRevert(CarvingAdoption.CarvingNotFound.selector);
        reg.renew(999);
    }
}
