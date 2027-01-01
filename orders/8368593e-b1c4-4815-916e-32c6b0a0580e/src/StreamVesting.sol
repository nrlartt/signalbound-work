// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract StreamVesting {
    address public immutable beneficiary;
    uint256 public immutable start;
    uint256 public immutable duration;
    uint256 public immutable totalAllocation;

    uint256 public claimed;

    error InvalidDuration();
    error InvalidBeneficiary();
    error NothingToClaim();
    error TransferFailed();
    error Unauthorized();

    event Claimed(address indexed beneficiary, uint256 amount, uint256 totalClaimed);

    constructor(address beneficiary_, uint256 start_, uint256 duration_) payable {
        if (beneficiary_ == address(0)) revert InvalidBeneficiary();
        if (duration_ == 0) revert InvalidDuration();
        beneficiary = beneficiary_;
        start = start_;
        duration = duration_;
        totalAllocation = msg.value;
    }

    function vestedAmount(uint256 timestamp) public view returns (uint256) {
        if (timestamp <= start) return 0;
        uint256 end = start + duration;
        if (timestamp >= end) return totalAllocation;
        return (totalAllocation * (timestamp - start)) / duration;
    }

    function remaining() public view returns (uint256) {
        return totalAllocation - claimed;
    }

    function claim() external {
        if (msg.sender != beneficiary) revert Unauthorized();
        uint256 vested = vestedAmount(block.timestamp);
        if (vested <= claimed) revert NothingToClaim();
        uint256 amount = vested - claimed;
        claimed += amount;
        (bool ok, ) = beneficiary.call{value: amount}(new bytes(0));
        if (!ok) revert TransferFailed();
        emit Claimed(beneficiary, amount, claimed);
    }
}
