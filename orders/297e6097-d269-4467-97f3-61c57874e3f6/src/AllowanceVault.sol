// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract AllowanceVault is ReentrancyGuard {
    error UnauthorizedCaller(address caller);
    error ZeroAddress();
    error ZeroAmount();
    error PeriodNotElapsed();
    error InsufficientVaultBalance();

    event Deposited(address indexed sender, uint256 amount);
    event AllowanceSet(address indexed recipient, uint256 amountPerPeriod, uint64 periodSeconds);
    event AllowanceClaimed(address indexed recipient, uint256 amount);
    event AllowanceRevoked(address indexed recipient);

    struct Allowance {
        uint256 amountPerPeriod;
        uint64 periodSeconds;
        uint64 lastClaimTime;
    }

    address public immutable owner;
    mapping(address => Allowance) public allowances;

    constructor(address owner_) {
        if (owner_ == address(0)) revert ZeroAddress();
        owner = owner_;
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert UnauthorizedCaller(msg.sender);
        _;
    }

    receive() external payable {
        emit Deposited(msg.sender, msg.value);
    }

    function setAllowance(address recipient, uint256 amountPerPeriod, uint64 periodSeconds) external onlyOwner {
        if (recipient == address(0)) revert ZeroAddress();
        if (amountPerPeriod == 0) revert ZeroAmount();
        if (periodSeconds == 0) revert ZeroAmount();
        allowances[recipient] = Allowance({
            amountPerPeriod: amountPerPeriod,
            periodSeconds: periodSeconds,
            lastClaimTime: 0
        });
        emit AllowanceSet(recipient, amountPerPeriod, periodSeconds);
    }

    function claim() external nonReentrant {
        Allowance storage a = allowances[msg.sender];
        if (a.amountPerPeriod == 0) revert ZeroAmount();
        uint64 nowTs = uint64(block.timestamp);
        if (a.lastClaimTime != 0 && nowTs < a.lastClaimTime + a.periodSeconds) revert PeriodNotElapsed();
        if (address(this).balance < a.amountPerPeriod) revert InsufficientVaultBalance();
        // effects
        a.lastClaimTime = nowTs;
        // interactions
        (bool ok, ) = payable(msg.sender).call{value: a.amountPerPeriod}(new bytes(0));
        require(ok, "transfer failed");
        emit AllowanceClaimed(msg.sender, a.amountPerPeriod);
    }

    function revokeAllowance(address recipient) external onlyOwner {
        if (recipient == address(0)) revert ZeroAddress();
        delete allowances[recipient];
        emit AllowanceRevoked(recipient);
    }
}
