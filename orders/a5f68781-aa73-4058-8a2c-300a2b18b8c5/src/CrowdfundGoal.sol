// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract CrowdfundGoal {
    address public immutable beneficiary;
    uint256 public immutable fundingGoal;
    uint64 public immutable deadline;

    mapping(address => uint256) public pledges;
    uint256 public totalPledged;
    bool public claimed;

    uint256 private _locked;

    error InvalidBeneficiary();
    error InvalidFundingGoal();
    error InvalidDeadline();
    error DeadlinePassed();
    error DeadlineNotReached();
    error GoalNotMet();
    error GoalMet();
    error AlreadyClaimed();
    error ZeroPledge();
    error Reentrancy();

    event Pledged(address indexed contributor, uint256 amount);
    event Claimed(address indexed beneficiary, uint256 amount);
    event Refunded(address indexed contributor, uint256 amount);

    constructor(address beneficiary_, uint256 fundingGoal_, uint64 deadline_) {
        if (beneficiary_ == address(0)) revert InvalidBeneficiary();
        if (fundingGoal_ == 0) revert InvalidFundingGoal();
        if (deadline_ <= block.timestamp) revert InvalidDeadline();
        beneficiary = beneficiary_;
        fundingGoal = fundingGoal_;
        deadline = deadline_;
    }

    modifier nonReentrant() {
        if (_locked == 1) revert Reentrancy();
        _locked = 1;
        _;
        _locked = 0;
    }

    function pledge() external payable {
        if (block.timestamp >= deadline) revert DeadlinePassed();
        if (msg.value == 0) revert ZeroPledge();
        pledges[msg.sender] += msg.value;
        totalPledged += msg.value;
        emit Pledged(msg.sender, msg.value);
    }

    function claim() external nonReentrant {
        if (msg.sender != beneficiary) revert InvalidBeneficiary();
        if (block.timestamp < deadline) revert DeadlineNotReached();
        if (totalPledged < fundingGoal) revert GoalNotMet();
        if (claimed) revert AlreadyClaimed();
        claimed = true;
        uint256 amount = totalPledged;
        (bool ok, ) = payable(beneficiary).call{value: amount}(new bytes(0));
        require(ok, "transfer failed");
        emit Claimed(beneficiary, amount);
    }

    function refund() external nonReentrant {
        if (block.timestamp < deadline) revert DeadlineNotReached();
        if (totalPledged >= fundingGoal) revert GoalMet();
        uint256 amount = pledges[msg.sender];
        if (amount == 0) revert ZeroPledge();
        pledges[msg.sender] = 0;
        (bool ok, ) = payable(msg.sender).call{value: amount}(new bytes(0));
        require(ok, "transfer failed");
        emit Refunded(msg.sender, amount);
    }
}
