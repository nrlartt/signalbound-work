// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

contract ValueFeed {
    uint256 public value;
    uint256 public updatedAt;
    uint256 public roundId;
    uint256 public maxAge;
    address public writer;

    event ValueUpdated(uint256 value, uint256 roundId, uint256 updatedAt);

    error InvalidMaxAge(uint256 maxAge);
    error UnauthorizedWriter(address caller);

    constructor(uint256 maxAge_, address writer_) {
        if (maxAge_ < 60 || maxAge_ > 86400) revert InvalidMaxAge(maxAge_);
        maxAge = maxAge_;
        writer = writer_;
    }

    function updateValue(uint256 newValue, uint256 newRoundId) external {
        if (msg.sender != writer) revert UnauthorizedWriter(msg.sender);
        value = newValue;
        roundId = newRoundId;
        updatedAt = block.timestamp;
        emit ValueUpdated(newValue, newRoundId, updatedAt);
    }
}
