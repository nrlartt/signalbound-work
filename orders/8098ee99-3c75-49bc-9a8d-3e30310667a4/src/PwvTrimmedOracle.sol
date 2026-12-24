// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title PwvTrimmedOracle
 * @dev Aggregates precipitable water vapor (PWV, microns) readings from 5
 * independent radiometer stations at the Chajnantor Submillimeter Array.
 *
 * Trust boundary:
 * - Only the 5 constructor-whitelisted stations may submit readings.
 * - A reading is fresh only while its age is <= maxAgeSec.
 * - trimmedMeanPwv() requires at least 4 fresh stations; otherwise it reverts
 *   instead of returning a stale or thinly sampled value.
 * - The trimmed mean drops the single lowest and single highest fresh reading
 *   before averaging the remaining middle values, suppressing outliers.
 */
contract PwvTrimmedOracle {
    event PwvSubmitted(address indexed station, uint32 microns, uint64 ts);

    error InsufficientFreshStations();
    error UnauthorizedStation();
    error InvalidPwv();
    error ZeroStation();
    error DuplicateStation();
    error InvalidMaxAge();

    address[5] public stations;
    mapping(address => uint32) public pwvReadings;
    mapping(address => uint64) public readingTimestamps;
    uint64 public maxAgeSec;

    constructor(address[5] memory _stations, uint64 _maxAgeSec) {
        if (_maxAgeSec < 30 || _maxAgeSec > 7200) {
            revert InvalidMaxAge();
        }

        for (uint8 i = 0; i < 5; i++) {
            if (_stations[i] == address(0)) {
                revert ZeroStation();
            }
            for (uint8 j = 0; j < i; j++) {
                if (_stations[j] == _stations[i]) {
                    revert DuplicateStation();
                }
            }
            stations[i] = _stations[i];
        }

        maxAgeSec = _maxAgeSec;
    }

    /**
     * @dev Submits a PWV reading for the calling station.
     * @param microns PWV value in microns, must be 50..25000 inclusive.
     */
    function submitPwv(uint32 microns) external {
        bool whitelisted = false;
        for (uint8 i = 0; i < 5; i++) {
            if (stations[i] == msg.sender) {
                whitelisted = true;
                break;
            }
        }
        if (!whitelisted) {
            revert UnauthorizedStation();
        }

        if (microns < 50 || microns > 25000) {
            revert InvalidPwv();
        }

        pwvReadings[msg.sender] = microns;
        readingTimestamps[msg.sender] = uint64(block.timestamp);
        emit PwvSubmitted(msg.sender, microns, uint64(block.timestamp));
    }

    /**
     * @dev Returns the trimmed mean of fresh PWV readings and the oldest fresh timestamp.
     * @return meanMicrons Integer mean of the middle 3 values after dropping min and max.
     * @return oldestFreshTs The oldest timestamp among all fresh stations.
     */
    function trimmedMeanPwv() external view returns (uint32 meanMicrons, uint64 oldestFreshTs) {
        uint32[5] memory values;
        uint64[5] memory timestamps;
        uint8 count = 0;
        uint64 current = uint64(block.timestamp);

        for (uint8 i = 0; i < 5; i++) {
            address station = stations[i];
            uint64 ts = readingTimestamps[station];
            if (ts != 0 && current - ts <= maxAgeSec) {
                values[count] = pwvReadings[station];
                timestamps[count] = ts;
                count++;
            }
        }

        if (count < 4) {
            revert InsufficientFreshStations();
        }

        // Sort fresh values ascending (simple insertion sort).
        for (uint8 i = 1; i < count; i++) {
            uint32 key = values[i];
            uint64 keyTs = timestamps[i];
            uint8 j = i;
            while (j > 0 && values[j - 1] > key) {
                values[j] = values[j - 1];
                timestamps[j] = timestamps[j - 1];
                j--;
            }
            values[j] = key;
            timestamps[j] = keyTs;
        }

        // Drop lowest (index 0) and highest (index count-1), average the middle.
        uint256 sum = 0;
        for (uint8 i = 1; i < count - 1; i++) {
            sum += values[i];
        }
        meanMicrons = uint32(sum / (count - 2));

        // Oldest timestamp among fresh stations.
        oldestFreshTs = timestamps[0];
        for (uint8 i = 1; i < count; i++) {
            if (timestamps[i] < oldestFreshTs) {
                oldestFreshTs = timestamps[i];
            }
        }
    }
}