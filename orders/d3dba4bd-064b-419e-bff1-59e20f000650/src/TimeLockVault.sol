// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title TimeLockVault
 * @dev An ETH time-lock vault where each wallet deposits its own ETH with a
 * 1-day lock and may withdraw only its own balance after its unlock time.
 * A new deposit extends only that depositor's lock. No admin withdrawal.
 */
contract TimeLockVault is ReentrancyGuard {
    // One day in seconds.
    uint256 public constant LOCK_DURATION = 1 days;

    // Per-depositor state.
    mapping(address => uint256) public balances;
    mapping(address => uint256) public unlockTimes;

    // Total ETH held by the vault.
    uint256 public totalDeposited;

    // Events.
    event Deposited(address indexed depositor, uint256 amount, uint256 unlockTime);
    event Withdrawn(address indexed depositor, uint256 amount);

    // Custom errors.
    error ZeroDeposit();
    error Locked(uint256 unlockTime);
    error ZeroWithdrawal();
    error InsufficientBalance(uint256 balance, uint256 requested);
    error FailedTransfer();

    /**
     * @dev Deposit ETH. Extends only this depositor's lock by LOCK_DURATION
     * from now. Reverts on zero deposit.
     */
    function deposit() external payable nonReentrant {
        if (msg.value == 0) revert ZeroDeposit();

        balances[msg.sender] += msg.value;
        unlockTimes[msg.sender] = block.timestamp + LOCK_DURATION;
        totalDeposited += msg.value;

        emit Deposited(msg.sender, msg.value, unlockTimes[msg.sender]);
    }

    /**
     * @dev Withdraw the caller's entire balance if the lock has expired.
     * Checks-effects-interactions: validate, transfer ETH, then update state.
     * Reverts if locked or if the balance is zero.
     */
    function withdraw() external nonReentrant {
        uint256 amount = balances[msg.sender];
        if (amount == 0) revert ZeroWithdrawal();
        if (block.timestamp < unlockTimes[msg.sender]) revert Locked(unlockTimes[msg.sender]);

        (bool sent, ) = payable(msg.sender).call{value: amount}(new bytes(0));
        if (!sent) revert FailedTransfer();

        balances[msg.sender] = 0;
        totalDeposited -= amount;

        emit Withdrawn(msg.sender, amount);
    }

    /**
     * @dev Withdraw a partial amount if the lock has expired.
     * Checks-effects-interactions: validate, transfer ETH, then update state.
     * Reverts if locked, zero amount, or insufficient balance.
     *
     * @param amount The amount of ETH to withdraw.
     */
    function withdraw(uint256 amount) external nonReentrant {
        if (amount == 0) revert ZeroWithdrawal();
        if (block.timestamp < unlockTimes[msg.sender]) revert Locked(unlockTimes[msg.sender]);
        if (balances[msg.sender] < amount) revert InsufficientBalance(balances[msg.sender], amount);

        (bool sent, ) = payable(msg.sender).call{value: amount}(new bytes(0));
        if (!sent) revert FailedTransfer();

        balances[msg.sender] -= amount;
        totalDeposited -= amount;

        emit Withdrawn(msg.sender, amount);
    }

    /**
     * @dev Returns the remaining lock time for the caller.
     */
    function timeUntilUnlock() external view returns (uint256) {
        if (block.timestamp >= unlockTimes[msg.sender]) return 0;
        return unlockTimes[msg.sender] - block.timestamp;
    }
}

/**
 * @title RejectingReceiver
 * @dev A contract that rejects incoming ETH, used to test transfer failure rollback.
 */
contract RejectingReceiver {
    receive() external payable {
        revert RejectETH();
    }

    error RejectETH();
}

/**
 * @title ReentrantReceiver
 * @dev A contract that attempts to reenter the vault during a withdrawal
 * to prove the reentrancy guard blocks the reentrant call.
 */
contract ReentrantReceiver {
    TimeLockVault public vault;

    constructor(address _vault) {
        vault = TimeLockVault(_vault);
    }

    function attack() external payable {
        (bool sent, ) = payable(address(vault)).call{value: 1 ether}(new bytes(0));
        if (!sent) revert TimeLockVault.FailedTransfer();
    }

    receive() external payable {
        if (address(vault).balance > 0) {
            vault.withdraw();
        }
    }
}
