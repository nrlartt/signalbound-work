// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import {DepositBox} from "../src/DepositBox.sol";

contract DepositBoxFuzzTest is Test {
    DepositBox public vault;

    function setUp() public {
        vault = new DepositBox();
    }

    function testFuzz_DepositIncreasesBalances(uint256 amount) public {
        amount = bound(amount, 1 wei, 1000 ether);
        address user = makeAddr("user");
        vm.deal(user, amount);
        uint256 beforeUser = vault.balances(user);
        uint256 beforeVault = address(vault).balance;
        vm.prank(user);
        vault.deposit{value: amount}();
        assertEq(vault.balances(user), beforeUser + amount);
        assertEq(address(vault).balance, beforeVault + amount);
    }

    function testFuzz_WithdrawReducesBalances(uint256 depositAmount, uint256 withdrawAmount) public {
        depositAmount = bound(depositAmount, 1 wei, 1000 ether);
        withdrawAmount = bound(withdrawAmount, 1 wei, depositAmount);
        address user = makeAddr("user");
        vm.deal(user, depositAmount);
        vm.prank(user);
        vault.deposit{value: depositAmount}();
        uint256 beforeUser = vault.balances(user);
        uint256 beforeVault = address(vault).balance;
        vm.prank(user);
        vault.withdraw(withdrawAmount);
        assertEq(vault.balances(user), beforeUser - withdrawAmount);
        assertEq(address(vault).balance, beforeVault - withdrawAmount);
    }

    function testFuzz_OverWithdrawReverts(uint256 depositAmount, uint256 extra) public {
        depositAmount = bound(depositAmount, 1 wei, 1000 ether);
        extra = bound(extra, 1 wei, 1000 ether);
        address user = makeAddr("user");
        vm.deal(user, depositAmount);
        vm.prank(user);
        vault.deposit{value: depositAmount}();
        vm.prank(user);
        vm.expectRevert();
        vault.withdraw(depositAmount + extra);
    }

    function testFuzz_PauseBlocksDepositsAndWithdrawals(uint256 amount) public {
        amount = bound(amount, 1 wei, 1000 ether);
        address user = makeAddr("user");
        vm.deal(user, amount);
        vm.prank(address(this));
        vault.pause();
        vm.prank(user);
        vm.expectRevert();
        vault.deposit{value: amount}();
        vm.prank(address(this));
        vault.unpause();
        vm.prank(user);
        vault.deposit{value: amount}();
        vm.prank(address(this));
        vault.pause();
        vm.prank(user);
        vm.expectRevert();
        vault.withdraw(amount);
        vm.prank(address(this));
        vault.unpause();
        vm.prank(user);
        vault.withdraw(amount);
    }
}
