// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import {AllowanceVault} from "../src/AllowanceVault.sol";

contract AllowanceVaultTest is Test {
    AllowanceVault vault;
    address owner;
    address recipient;
    address other;

    function setUp() public {
        owner = makeAddr("owner");
        recipient = makeAddr("recipient");
        other = makeAddr("other");
        vault = new AllowanceVault(owner);
        vm.deal(address(vault), 10 ether);
    }

    function testDeposit() public {
        vm.deal(address(this), 1 ether);
        vm.expectEmit(true, false, false, true);
        emit AllowanceVault.Deposited(address(this), 1 ether);
        (bool ok, ) = payable(address(vault)).call{value: 1 ether}(new bytes(0));
        assertTrue(ok);
    }

    function testSetAllowance() public {
        vm.prank(owner);
        vm.expectEmit(true, false, false, true);
        emit AllowanceVault.AllowanceSet(recipient, 1 ether, 1 days);
        vault.setAllowance(recipient, 1 ether, 1 days);
        (uint256 amt, uint64 period, uint64 last) = vault.allowances(recipient);
        assertEq(amt, 1 ether);
        assertEq(period, 1 days);
        assertEq(last, 0);
    }

    function testSetAllowanceUnauthorized() public {
        vm.prank(other);
        vm.expectRevert(abi.encodeWithSelector(AllowanceVault.UnauthorizedCaller.selector, other));
        vault.setAllowance(recipient, 1 ether, 1 days);
    }

    function testSetAllowanceZeroAddress() public {
        vm.prank(owner);
        vm.expectRevert(AllowanceVault.ZeroAddress.selector);
        vault.setAllowance(address(0), 1 ether, 1 days);
    }

    function testSetAllowanceZeroAmount() public {
        vm.prank(owner);
        vm.expectRevert(AllowanceVault.ZeroAmount.selector);
        vault.setAllowance(recipient, 0, 1 days);
    }

    function testClaim() public {
        vm.prank(owner);
        vault.setAllowance(recipient, 1 ether, 1 days);
        vm.prank(recipient);
        vm.expectEmit(true, false, false, true);
        emit AllowanceVault.AllowanceClaimed(recipient, 1 ether);
        vault.claim();
        assertEq(recipient.balance, 1 ether);
    }

    function testClaimPeriodNotElapsed() public {
        vm.prank(owner);
        vault.setAllowance(recipient, 1 ether, 1 days);
        vm.prank(recipient);
        vault.claim();
        vm.prank(recipient);
        vm.expectRevert(AllowanceVault.PeriodNotElapsed.selector);
        vault.claim();
    }

    function testClaimAfterPeriod() public {
        vm.prank(owner);
        vault.setAllowance(recipient, 1 ether, 1 days);
        vm.prank(recipient);
        vault.claim();
        vm.warp(block.timestamp + 1 days);
        vm.prank(recipient);
        vault.claim();
        assertEq(recipient.balance, 2 ether);
    }

    function testClaimInsufficientBalance() public {
        AllowanceVault v2 = new AllowanceVault(owner);
        vm.prank(owner);
        v2.setAllowance(recipient, 1 ether, 1 days);
        vm.prank(recipient);
        vm.expectRevert(AllowanceVault.InsufficientVaultBalance.selector);
        v2.claim();
    }

    function testRevoke() public {
        vm.prank(owner);
        vault.setAllowance(recipient, 1 ether, 1 days);
        vm.prank(owner);
        vm.expectEmit(true, false, false, false);
        emit AllowanceVault.AllowanceRevoked(recipient);
        vault.revokeAllowance(recipient);
        vm.prank(recipient);
        vm.expectRevert(AllowanceVault.ZeroAmount.selector);
        vault.claim();
    }

    function testRevokeUnauthorized() public {
        vm.prank(other);
        vm.expectRevert(abi.encodeWithSelector(AllowanceVault.UnauthorizedCaller.selector, other));
        vault.revokeAllowance(recipient);
    }
}
