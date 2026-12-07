// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/TimeLockVault.sol";

contract TimeLockVaultTest is Test {
    TimeLockVault public vault;
    address public user;
    address public other;

    function setUp() public {
        vault = new TimeLockVault();
        user = makeAddr("user");
        other = makeAddr("other");
        vm.deal(user, 10 ether);
        vm.deal(other, 10 ether);
    }

    function testDepositSetsBalanceAndUnlockTime() public {
        vm.prank(user);
        vault.deposit{value: 1 ether}();

        assertEq(vault.balances(user), 1 ether);
        assertEq(vault.unlockTimes(user), block.timestamp + 1 days);
        assertEq(vault.totalDeposited(), 1 ether);
    }

    function testNewDepositExtendsLock() public {
        vm.prank(user);
        vault.deposit{value: 1 ether}();
        uint256 firstUnlock = vault.unlockTimes(user);

        vm.warp(block.timestamp + 12 hours);
        vm.deal(user, 10 ether);
        vm.prank(user);
        vault.deposit{value: 2 ether}();

        assertEq(vault.unlockTimes(user), block.timestamp + 1 days);
        assertEq(vault.balances(user), 3 ether);
        assertGt(vault.unlockTimes(user), firstUnlock);
    }

    function testEarlyWithdrawalReverts() public {
        vm.prank(user);
        vault.deposit{value: 1 ether}();

        vm.expectPartialRevert(TimeLockVault.Locked.selector);
        vm.prank(user);
        vault.withdraw();
    }

    function testExactUnlockAllowsWithdrawal() public {
        vm.prank(user);
        vault.deposit{value: 1 ether}();

        vm.warp(block.timestamp + 1 days);
        vm.prank(user);
        vault.withdraw();

        assertEq(vault.balances(user), 0);
        assertEq(vault.totalDeposited(), 0);
    }

    function testPartialWithdrawalKeepsRemainder() public {
        vm.prank(user);
        vault.deposit{value: 10 ether}();

        vm.warp(block.timestamp + 1 days);
        uint256 partialAmount = 3 ether;
        vm.prank(user);
        vault.withdraw(partialAmount);

        assertEq(vault.balances(user), 7 ether);
        assertEq(vault.totalDeposited(), 7 ether);

        // Remainder can be withdrawn cleanly after unlock.
        vm.prank(user);
        vault.withdraw();
        assertEq(vault.balances(user), 0);
    }

    function testUnauthorizedWithdrawalReverts() public {
        vm.prank(user);
        vault.deposit{value: 1 ether}();

        vm.warp(block.timestamp + 1 days);
        vm.prank(other);
        vm.expectRevert(TimeLockVault.ZeroWithdrawal.selector);
        vault.withdraw();
    }

    function testZeroDepositReverts() public {
        vm.prank(user);
        vm.expectRevert(TimeLockVault.ZeroDeposit.selector);
        vault.deposit{value: 0}();
    }

    function testZeroWithdrawalReverts() public {
        vm.prank(user);
        vault.deposit{value: 1 ether}();
        vm.warp(block.timestamp + 1 days);

        vm.expectRevert(TimeLockVault.ZeroWithdrawal.selector);
        vm.prank(user);
        vault.withdraw(0);
    }

    function testInsufficientBalanceReverts() public {
        vm.prank(user);
        vault.deposit{value: 1 ether}();
        vm.warp(block.timestamp + 1 days);

        vm.expectPartialRevert(TimeLockVault.InsufficientBalance.selector);
        vm.prank(user);
        vault.withdraw(2 ether);
    }

    function testTransferFailureRollsBack() public {
        address rejecter = makeAddr("rejecter");
        RejectingReceiver receiver = new RejectingReceiver();
        vm.deal(user, 10 ether);

        vm.prank(user);
        vault.deposit{value: 1 ether}();
        vm.warp(block.timestamp + 1 days);

        // Sending ETH directly to a contract that rejects it must fail without
        // changing the vault's accounting.
        (bool ok, ) = payable(address(receiver)).call{value: 1 ether}(new bytes(0));
        assertFalse(ok);

        vm.prank(user);
        vault.withdraw();

        assertEq(vault.balances(user), 0);
        assertEq(vault.totalDeposited(), 0);
    }

    function testReentrancyBlocked() public {
        address attacker = makeAddr("attacker");
        vm.deal(attacker, 10 ether);

        ReentrantReceiver receiver = new ReentrantReceiver(address(vault));
        vm.prank(attacker);
        // Deposit through the receiver so receive() can re-enter vault.withdraw()
        (bool sent, ) = payable(address(receiver)).call{value: 1 ether}(new bytes(0));
        assert(sent);

        vm.warp(block.timestamp + 1 days);

        // The receiver's receive() reenters vault.withdraw(), which must be
        // blocked by the nonReentrant guard so the outer call reverts.
        vm.expectRevert(TimeLockVault.FailedTransfer.selector);
        vm.prank(attacker);
        receiver.attack{value: 1 ether}();
    }

    function testWithdrawalUpdatesStateAfterTransfer() public {
        vm.prank(user);
        vault.deposit{value: 5 ether}();
        vm.warp(block.timestamp + 1 days);

        uint256 balanceBefore = address(vault).balance;
        vm.prank(user);
        vault.withdraw();

        assertEq(vault.balances(user), 0);
        assertEq(vault.totalDeposited(), 0);
        assertEq(address(vault).balance, balanceBefore - 5 ether);
    }

    function testPartialWithdrawalUpdatesStateAfterTransfer() public {
        vm.prank(user);
        vault.deposit{value: 10 ether}();
        vm.warp(block.timestamp + 1 days);

        uint256 balanceBefore = address(vault).balance;
        vm.prank(user);
        vault.withdraw(4 ether);

        assertEq(vault.balances(user), 6 ether);
        assertEq(vault.totalDeposited(), 6 ether);
        assertEq(address(vault).balance, balanceBefore - 4 ether);
    }
}
