// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import {PressRoles} from "../src/PressRoles.sol";

contract PressRolesTest is Test {
    PressRoles internal roles;
    address internal alice;
    address internal bob;
    bytes32 internal editor;
    bytes32 internal printer;
    bytes32 internal courier;

    function setUp() public {
        roles = new PressRoles();
        alice = makeAddr("alice");
        bob = makeAddr("bob");
        editor = roles.EDITOR();
        printer = roles.PRINTER();
        courier = roles.COURIER();
    }

    function test_grant_and_check() public {
        assertEq(roles.ADMIN(), address(this));
        assertEq(editor, keccak256("EDITOR"));
        assertEq(printer, keccak256("PRINTER"));
        assertEq(courier, keccak256("COURIER"));

        vm.expectEmit(true, true, false, true, address(roles));
        emit PressRoles.Granted(alice, editor, 0);
        roles.grant(alice, editor, 0);

        assertTrue(roles.hasRole(alice, editor));
        assertFalse(roles.hasRole(alice, printer));
        assertFalse(roles.hasRole(bob, editor));
        assertEq(roles.expiryOf(alice, editor), 0);
        assertEq(roles.holders(editor), 1);

        vm.expectRevert(PressRoles.UnknownRole.selector);
        roles.grant(alice, keccak256("JANITOR"), 0);

        vm.expectRevert(PressRoles.BadExpiry.selector);
        roles.grant(bob, printer, uint64(block.timestamp));
    }

    function test_expiry_ends_role() public {
        // Expiry boundary: anything <= block.timestamp (non-zero) is rejected.
        vm.warp(1000);
        vm.expectRevert(PressRoles.BadExpiry.selector);
        roles.grant(bob, editor, uint64(block.timestamp));
        vm.expectRevert(PressRoles.BadExpiry.selector);
        roles.grant(bob, editor, uint64(block.timestamp - 1));
        vm.expectRevert(PressRoles.BadExpiry.selector);
        roles.grant(bob, editor, 1);
        assertFalse(roles.hasRole(bob, editor));
        assertEq(roles.holders(editor), 0);
        assertEq(roles.expiryOf(bob, editor), 0);

        // The smallest valid expiry is now + 1, and it ends exactly at that timestamp.
        uint64 next = uint64(block.timestamp + 1);
        roles.grant(bob, editor, next);
        assertTrue(roles.hasRole(bob, editor));
        assertEq(roles.expiryOf(bob, editor), next);
        vm.warp(uint256(next));
        assertFalse(roles.hasRole(bob, editor));

        uint64 exp = uint64(block.timestamp + 1 days);
        roles.grant(alice, courier, exp);
        assertTrue(roles.hasRole(alice, courier));
        assertEq(roles.expiryOf(alice, courier), exp);

        vm.warp(uint256(exp) - 1);
        assertTrue(roles.hasRole(alice, courier));

        vm.warp(uint256(exp));
        assertFalse(roles.hasRole(alice, courier));
        // Expired but not revoked: still counted as granted.
        assertEq(roles.holders(courier), 1);

        // An expired grant can be renewed without double counting.
        uint64 exp2 = uint64(block.timestamp + 2 days);
        roles.grant(alice, courier, exp2);
        assertTrue(roles.hasRole(alice, courier));
        assertEq(roles.holders(courier), 1);
        assertEq(roles.expiryOf(alice, courier), exp2);
    }

    function test_regrant_reverts() public {
        roles.grant(alice, printer, 0);
        vm.expectRevert(PressRoles.AlreadyGranted.selector);
        roles.grant(alice, printer, 0);
        assertEq(roles.holders(printer), 1);
    }

    function test_revoke() public {
        roles.grant(alice, editor, 0);

        vm.expectEmit(true, true, false, false, address(roles));
        emit PressRoles.Revoked(alice, editor);
        roles.revoke(alice, editor);

        assertFalse(roles.hasRole(alice, editor));
        assertEq(roles.holders(editor), 0);
        assertEq(roles.expiryOf(alice, editor), 0);

        vm.expectRevert(PressRoles.NotGranted.selector);
        roles.revoke(alice, editor);

        // Can be granted again after revocation.
        roles.grant(alice, editor, 0);
        assertTrue(roles.hasRole(alice, editor));
    }

    function test_renounce() public {
        roles.grant(alice, courier, 0);
        roles.grant(bob, courier, 0);
        assertEq(roles.holders(courier), 2);

        vm.expectEmit(true, true, false, false, address(roles));
        emit PressRoles.Renounced(alice, courier);
        vm.prank(alice);
        roles.renounce(courier);

        assertFalse(roles.hasRole(alice, courier));
        assertTrue(roles.hasRole(bob, courier));
        assertEq(roles.holders(courier), 1);

        vm.expectRevert(PressRoles.NotGranted.selector);
        vm.prank(alice);
        roles.renounce(courier);
    }

    function test_only_admin_grants() public {
        vm.expectRevert(PressRoles.NotAdmin.selector);
        vm.prank(alice);
        roles.grant(alice, editor, 0);

        roles.grant(bob, printer, 0);
        vm.expectRevert(PressRoles.NotAdmin.selector);
        vm.prank(alice);
        roles.revoke(bob, printer);

        assertFalse(roles.hasRole(alice, editor));
        assertTrue(roles.hasRole(bob, printer));
    }
}
