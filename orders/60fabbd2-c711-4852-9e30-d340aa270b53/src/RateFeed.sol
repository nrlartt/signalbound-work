// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract RateFeed {
    uint256 public rate;
    uint256 public updatedAt;
    uint256 public roundId;
    uint256 public maxAge;

    address public writer;

    error StaleRate(uint256 updatedAt, uint256 maxAge);
    error InvalidMaxAge(uint256 maxAge);
    error UnauthorizedWriter(address caller);

    event RateUpdated(uint256 rate, uint256 updatedAt, uint256 roundId);
    event MaxAgeUpdated(uint256 maxAge);

    constructor(address _writer, uint256 _maxAge) {
        if (_maxAge < 60 || _maxAge > 86400) revert InvalidMaxAge(_maxAge);
        writer = _writer;
        maxAge = _maxAge;
    }

    modifier onlyWriter() {
        if (msg.sender != writer) revert UnauthorizedWriter(msg.sender);
        _;
    }

    function setMaxAge(uint256 _maxAge) external onlyWriter {
        if (_maxAge < 60 || _maxAge > 86400) revert InvalidMaxAge(_maxAge);
        maxAge = _maxAge;
        emit MaxAgeUpdated(_maxAge);
    }

    function update(uint256 newRate, uint256 newUpdatedAt) external onlyWriter {
        rate = newRate;
        updatedAt = newUpdatedAt;
        roundId += 1;
        emit RateUpdated(newRate, newUpdatedAt, roundId);
    }

    function readFreshRate() external view returns (uint256) {
        if (block.timestamp - updatedAt > maxAge) revert StaleRate(updatedAt, maxAge);
        return rate;
    }
}
