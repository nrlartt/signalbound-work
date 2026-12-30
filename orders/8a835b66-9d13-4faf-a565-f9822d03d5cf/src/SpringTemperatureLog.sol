// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title SpringTemperatureLog
/// @notice Tiny logbook of temperature readings in tenths of a degree Celsius.
contract SpringTemperatureLog {
    address public keeper;
    uint16 public newestReading;
    uint256 public newestTimestamp;
    uint256 public readingCount;

    error NotKeeper();
    error ReadingTooHigh();
    error NoEth();

    event ReadingAdded(uint16 celsiusTenths, uint256 timestamp);

    constructor() {
        keeper = msg.sender;
    }

    /// @notice Submit a new reading. Only the keeper may call.
    /// @param celsiusTenths Reading in tenths of a degree Celsius.
    function record(uint16 celsiusTenths) external {
        if (msg.sender != keeper) revert NotKeeper();
        if (celsiusTenths > 1000) revert ReadingTooHigh();
        newestReading = celsiusTenths;
        newestTimestamp = block.timestamp;
        readingCount++;
        emit ReadingAdded(celsiusTenths, block.timestamp);
    }

    receive() external payable {
        revert NoEth();
    }

    fallback() external payable {
        revert NoEth();
    }
}
