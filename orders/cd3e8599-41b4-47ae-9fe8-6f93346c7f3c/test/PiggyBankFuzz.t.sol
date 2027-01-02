// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/PiggyBankVault.sol";

contract PiggyBankFuzzTest is Test {
    PiggyBankVault vault;

    function setUp() public {
        vault = new PiggyBankVault();
    }

    function testFuzz_PrematureWithdrawReverts(uint256 amount, uint64 unlockOffset) public {
        amount = bound(amount, 1 wei, 100 ether);
        unlockOffset = uint64(bound(uint256(unlockOffset), 1, 365 days));
        address user = makeAddr("user");
        vm.deal(user, amount);
        vm.prank(user);
        vault.deposit{value: amount}(uint64(block.timestamp + unlockOffset));
        vm.prank(user);
        vm.expectRevert();
        vault.withdraw(amount);
    }

    function testFuzz_WithdrawAfterUnlockExact(uint256 depositAmount, uint256 withdrawAmount) public {
        depositAmount = bound(depositAmount, 1 wei, 100 ether);
        address user = makeAddr("user");
        vm.deal(user, depositAmount);
        vm.prank(user);
        vault.deposit{value: depositAmount}(uint64(block.timestamp));
        withdrawAmount = bound(withdrawAmount, 1 wei, depositAmount);
        uint256 vBefore = address(vault).balance;
        (uint256 uBefore, ) = vault.accounts(user);
        vm.warp(block.timestamp + 1);
        vm.prank(user);
        vault.withdraw(withdrawAmount);
        (uint256 uAfter, ) = vault.accounts(user);
        assertEq(uAfter, uBefore - withdrawAmount);
        assertEq(address(vault).balance, vBefore - withdrawAmount);
    }

    function testFuzz_OverWithdrawReverts(uint256 depositAmount, uint256 extra) public {
        depositAmount = bound(depositAmount, 1 wei, 100 ether);
        extra = bound(extra, 1, 100 ether);
        address user = makeAddr("user");
        vm.deal(user, depositAmount);
        vm.prank(user);
        vault.deposit{value: depositAmount}(uint64(block.timestamp));
        vm.warp(block.timestamp + 1);
        vm.prank(user);
        vm.expectRevert();
        vault.withdraw(depositAmount + extra);
    }

    function testFuzz_InvariantBalance(uint256 a1, uint256 a2, uint256 w) public {
        a1 = bound(a1, 1 wei, 50 ether);
        a2 = bound(a2, 1 wei, 50 ether);
        address u1 = makeAddr("u1");
        address u2 = makeAddr("u2");
        vm.deal(u1, a1);
        vm.prank(u1);
        vault.deposit{value: a1}(uint64(block.timestamp));
        vm.deal(u2, a2);
        vm.prank(u2);
        vault.deposit{value: a2}(uint64(block.timestamp));
        w = bound(w, 1 wei, a1);
        vm.warp(block.timestamp + 1);
        vm.prank(u1);
        vault.withdraw(w);
        assertEq(vault.totalDeposits() - vault.totalWithdrawals(), address(vault).balance);
    }
}
