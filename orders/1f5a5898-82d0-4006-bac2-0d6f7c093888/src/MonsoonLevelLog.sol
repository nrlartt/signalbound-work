// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title MonsoonLevelLog
/// @notice Stores monsoon water level readings recorded by a single keeper.
contract MonsoonLevelLog {
    /// @notice The only address permitted to record readings.
    address public keeper;

    /// @notice The most recently recorded level in centimeters.
    uint256 public latestLevel;

    /// @notice The block timestamp at which the latest level was recorded.
    uint256 public latestTimestamp;

    /// @notice The total number of readings recorded.
    uint256 public totalReadings;

    /// @notice Raised when a non-keeper attempts to record a reading.
    error NotKeeper();

    /// @notice Raised when a recorded level exceeds 5000 centimeters.
    error LevelTooHigh(uint256 level);

    /// @notice Emitted when a valid reading is recorded.
    event LevelRecorded(uint256 level, uint256 timestamp);

    /// @param keeper_ The address authorized to record readings.
    constructor(address keeper_) {
        keeper = keeper_;
    }

    /// @notice Records a water level reading.
    /// @param levelCm The level in centimeters. Must not exceed 5000.
    function record(uint256 levelCm) external {
        if (msg.sender != keeper) {
            revert NotKeeper();
        }
        if (levelCm > 5000) {
            revert LevelTooHigh(levelCm);
        }

        latestLevel = levelCm;
        latestTimestamp = block.timestamp;
        totalReadings += 1;

        emit LevelRecorded(levelCm, block.timestamp);
    }
}
