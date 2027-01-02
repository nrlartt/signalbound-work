// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/BadgeRegistry.sol";

contract BadgeRegistryTest is Test {
    BadgeRegistry internal registry;

    address internal issuer;
    address internal alice;
    address internal bob;

    bytes32 internal constant BADGE_A = keccak256("badge-a");
    bytes32 internal constant BADGE_B = keccak256("badge-b");
    string internal constant URI_A = "ipfs://badge-a";
    string internal constant URI_B = "ipfs://badge-b";

    function setUp() public {
        issuer = address(this);
        alice = makeAddr("alice");
        bob = makeAddr("bob");
        registry = new BadgeRegistry();
    }

    function testIssuerIsDeployer() public view {
        assertEq(registry.issuer(), issuer);
    }

    function testIssueBadgeStoresActiveStatusAndIssuedAt() public {
        uint64 expectedIssuedAt = 1_700_000_000;
        vm.warp(expectedIssuedAt);

        registry.issueBadge(alice, BADGE_A, URI_A);

        (bool active, uint64 issuedAt) = registry.hasBadge(alice, BADGE_A);
        assertTrue(active);
        assertEq(issuedAt, expectedIssuedAt);
    }

    function testIssueBadgeEmitsEvent() public {
        uint64 expectedIssuedAt = 1_700_000_100;
        vm.warp(expectedIssuedAt);

        vm.expectEmit(true, true, false, true, address(registry));
        emit BadgeRegistry.BadgeIssued(alice, BADGE_A, URI_A, expectedIssuedAt);

        registry.issueBadge(alice, BADGE_A, URI_A);
    }

    function testIssueBadgeRevertsOnZeroAddress() public {
        vm.expectRevert(BadgeRegistry.ZeroAddress.selector);
        registry.issueBadge(address(0), BADGE_A, URI_A);
    }

    function testIssueBadgeRevertsOnZeroBadgeId() public {
        vm.expectRevert(BadgeRegistry.ZeroBadgeId.selector);
        registry.issueBadge(alice, bytes32(0), URI_A);
    }

    function testIssueBadgeRevertsOnDuplicateActiveBadge() public {
        registry.issueBadge(alice, BADGE_A, URI_A);

        vm.expectRevert(abi.encodeWithSelector(BadgeRegistry.DuplicateBadge.selector, alice, BADGE_A));
        registry.issueBadge(alice, BADGE_A, URI_B);
    }

    function testIssueBadgeRevertsWhenCallerIsNotIssuer() public {
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(BadgeRegistry.NotIssuer.selector, alice));
        registry.issueBadge(alice, BADGE_A, URI_A);
    }

    function testDifferentRecipientsOrBadgeIdsAreIndependent() public {
        registry.issueBadge(alice, BADGE_A, URI_A);
        registry.issueBadge(alice, BADGE_B, URI_B);
        registry.issueBadge(bob, BADGE_A, URI_A);

        (bool aliceAActive,) = registry.hasBadge(alice, BADGE_A);
        (bool aliceBActive,) = registry.hasBadge(alice, BADGE_B);
        (bool bobAActive,) = registry.hasBadge(bob, BADGE_A);
        (bool bobBActive,) = registry.hasBadge(bob, BADGE_B);

        assertTrue(aliceAActive);
        assertTrue(aliceBActive);
        assertTrue(bobAActive);
        assertFalse(bobBActive);
    }

    function testRevokeBadgeClearsActiveStatus() public {
        uint64 issuedAt = 1_700_000_200;
        vm.warp(issuedAt);
        registry.issueBadge(alice, BADGE_A, URI_A);

        registry.revokeBadge(alice, BADGE_A);

        (bool active, uint64 storedIssuedAt) = registry.hasBadge(alice, BADGE_A);
        assertFalse(active);
        assertEq(storedIssuedAt, issuedAt);
    }

    function testRevokeBadgeEmitsEvent() public {
        registry.issueBadge(alice, BADGE_A, URI_A);

        vm.expectEmit(true, true, false, false, address(registry));
        emit BadgeRegistry.BadgeRevoked(alice, BADGE_A);

        registry.revokeBadge(alice, BADGE_A);
    }

    function testRevokeBadgeRevertsWhenNotActive() public {
        vm.expectRevert(abi.encodeWithSelector(BadgeRegistry.BadgeNotActive.selector, alice, BADGE_A));
        registry.revokeBadge(alice, BADGE_A);
    }

    function testRevokeBadgeRevertsWhenCallerIsNotIssuer() public {
        registry.issueBadge(alice, BADGE_A, URI_A);

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(BadgeRegistry.NotIssuer.selector, alice));
        registry.revokeBadge(alice, BADGE_A);
    }

    function testCanReissueAfterRevocation() public {
        uint64 firstIssuedAt = 1_700_000_300;
        uint64 secondIssuedAt = 1_700_000_400;

        vm.warp(firstIssuedAt);
        registry.issueBadge(alice, BADGE_A, URI_A);
        registry.revokeBadge(alice, BADGE_A);

        vm.warp(secondIssuedAt);
        registry.issueBadge(alice, BADGE_A, URI_B);

        (bool active, uint64 issuedAt) = registry.hasBadge(alice, BADGE_A);
        assertTrue(active);
        assertEq(issuedAt, secondIssuedAt);
    }

    function testHasBadgeReturnsFalseForUnknownBadge() public view {
        (bool active, uint64 issuedAt) = registry.hasBadge(alice, BADGE_A);
        assertFalse(active);
        assertEq(issuedAt, 0);
    }

    function testRevokeDoesNotAffectOtherBadges() public {
        registry.issueBadge(alice, BADGE_A, URI_A);
        registry.issueBadge(alice, BADGE_B, URI_B);

        registry.revokeBadge(alice, BADGE_A);

        (bool activeA,) = registry.hasBadge(alice, BADGE_A);
        (bool activeB,) = registry.hasBadge(alice, BADGE_B);
        assertFalse(activeA);
        assertTrue(activeB);
    }
}
