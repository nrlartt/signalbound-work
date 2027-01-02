// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract PiggyBankVault {
    struct Account {
        uint256 balance;
        uint64 unlockTime;
    }

    mapping(address => Account) public accounts;
    uint256 public totalDeposits;
    uint256 public totalWithdrawals;

    event Deposited(address indexed user, uint256 amount, uint64 unlockTime);
    event Withdrawn(address indexed user, uint256 amount);

    error Locked(uint64 unlockTime);
    error InsufficientBalance(uint256 requested, uint256 available);
    error InvalidUnlockTime();

    function deposit(uint64 unlockTime) external payable {
        if (unlockTime < block.timestamp) revert InvalidUnlockTime();
        Account storage a = accounts[msg.sender];
        if (a.unlockTime != 0 && unlockTime < a.unlockTime) revert InvalidUnlockTime();
        a.balance += msg.value;
        a.unlockTime = unlockTime == 0 ? a.unlockTime : unlockTime;
        if (a.unlockTime == 0) a.unlockTime = uint64(block.timestamp);
        totalDeposits += msg.value;
        emit Deposited(msg.sender, msg.value, a.unlockTime);
    }

    function withdraw(uint256 amount) external {
        Account storage a = accounts[msg.sender];
        if (block.timestamp < a.unlockTime) revert Locked(a.unlockTime);
        if (amount > a.balance) revert InsufficientBalance(amount, a.balance);
        a.balance -= amount;
        totalWithdrawals += amount;
        (bool ok, ) = payable(msg.sender).call{value: amount}(new bytes(0));
        require(ok, "transfer failed");
        emit Withdrawn(msg.sender, amount);
    }
}
