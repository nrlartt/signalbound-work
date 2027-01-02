// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract IndexFeed {
    uint256 public value;
    uint256 public updatedAt;
    uint256 public roundId;
    uint256 public maxAge;

    address public writer;

    event ValueUpdated(uint256 indexed roundId, uint256 value, uint256 updatedAt);

    error StaleReading(uint256 updatedAt, uint256 maxAge);
    error MaxAgeOutOfBounds(uint256 maxAge);
    error OnlyWriter();

    constructor(address _writer, uint256 _maxAge) {
        if (_maxAge < 60 || _maxAge > 86400) revert MaxAgeOutOfBounds(_maxAge);
        writer = _writer;
        maxAge = _maxAge;
    }

    modifier onlyWriter() {
        if (msg.sender != writer) revert OnlyWriter();
        _;
    }

    function setMaxAge(uint256 _maxAge) external onlyWriter {
        if (_maxAge < 60 || _maxAge > 86400) revert MaxAgeOutOfBounds(_maxAge);
        maxAge = _maxAge;
    }

    function update(uint256 newValue, uint256 newRoundId) external onlyWriter {
        value = newValue;
        updatedAt = block.timestamp;
        roundId = newRoundId;
        emit ValueUpdated(newRoundId, newValue, block.timestamp);
    }

    function getLatestFreshValue() external view returns (uint256) {
        if (block.timestamp - updatedAt > maxAge) revert StaleReading(updatedAt, maxAge);
        return value;
    }
}
