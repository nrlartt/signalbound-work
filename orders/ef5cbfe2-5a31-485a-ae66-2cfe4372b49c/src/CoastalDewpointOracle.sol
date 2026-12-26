// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title CoastalDewpointOracle
/// @notice Aggregates humidity (bps, 0..10000) and liquid-water-content (mg/m3) reports
/// from authorized ridge hygrometers for the Alto Patache Camanchaca Fog-Harvesting Network.
/// @dev Trust boundary:
/// - Writer/admin (constructor argument) is the only account that may manage the sensor registry and config.
/// - Only authorized sensors may submit readings.
/// - A reading is stale when block.timestamp - timestamp > maxAgeSeconds; stale readings are never accepted
///   and are ignored by consensus. Readers must refuse when fewer than 5 fresh readings exist.
/// - If writers stop submitting, freshCount drops and consensus reverts with InsufficientFreshSensors.
contract CoastalDewpointOracle {
    /// @notice Admin/writer authorized to manage sensors and configuration.
    address public immutable writer;
    /// @notice Maximum age (seconds) for a reading to be considered fresh.
    uint256 public maxAgeSeconds;
    /// @notice Spread threshold (basis points) above which a DewpointAnomaly is emitted.
    uint256 public anomalyThresholdBps;

    struct Reading {
        uint256 humidityBps;
        uint256 lwcMgM3;
        uint256 timestamp;
        bool exists;
    }

    /// @notice Whether a sensor address is authorized to submit.
    mapping(address => bool) public isAuthorized;
    /// @notice Latest reading per sensor.
    mapping(address => Reading) public readings;
    /// @notice Registry of sensor addresses (may contain deauthorized entries; authorization is checked on use).
    address[] public sensors;

    event SensorAdded(address indexed sensor);
    event SensorRemoved(address indexed sensor);
    event ReadingSubmitted(address indexed sensor, uint256 humidityBps, uint256 lwcMgM3, uint256 timestamp);
    event DewpointAnomaly(uint256 spreadBps, uint256 thresholdBps, uint256 minHumidityBps, uint256 maxHumidityBps);
    event MaxAgeUpdated(uint256 maxAgeSeconds);
    event AnomalyThresholdUpdated(uint256 thresholdBps);

    error NotWriter();
    error ZeroAddress();
    error AlreadyAuthorized();
    error NotAuthorizedSensor();
    error HumidityOutOfBounds(uint256 humidityBps);
    error StaleTimestamp(uint256 timestamp, uint256 currentTimestamp);
    error FutureTimestamp(uint256 timestamp, uint256 currentTimestamp);
    error InsufficientFreshSensors(uint256 fresh, uint256 required);
    error InvalidMaxAge();

    modifier onlyWriter() {
        if (msg.sender != writer) revert NotWriter();
        _;
    }

    /// @param writer_ Admin account allowed to manage registry and config.
    /// @param maxAgeSeconds_ Stale-reading expiry window in seconds.
    /// @param anomalyThresholdBps_ Spread threshold in basis points for DewpointAnomaly.
    constructor(address writer_, uint256 maxAgeSeconds_, uint256 anomalyThresholdBps_) {
        if (writer_ == address(0)) revert ZeroAddress();
        if (maxAgeSeconds_ == 0) revert InvalidMaxAge();
        writer = writer_;
        maxAgeSeconds = maxAgeSeconds_;
        anomalyThresholdBps = anomalyThresholdBps_;
    }

    /// @notice Authorize a ridge hygrometer to submit readings.
    /// @param sensor The sensor address to authorize.
    function addSensor(address sensor) external onlyWriter {
        if (sensor == address(0)) revert ZeroAddress();
        if (isAuthorized[sensor]) revert AlreadyAuthorized();
        isAuthorized[sensor] = true;
        sensors.push(sensor);
        emit SensorAdded(sensor);
    }

    /// @notice Remove a ridge hygrometer from the authorized registry.
    /// @param sensor The sensor address to remove.
    function removeSensor(address sensor) external onlyWriter {
        if (!isAuthorized[sensor]) revert NotAuthorizedSensor();
        isAuthorized[sensor] = false;
        uint256 len = sensors.length;
        for (uint256 i = 0; i < len; i++) {
            if (sensors[i] == sensor) {
                sensors[i] = sensors[len - 1];
                sensors.pop();
                break;
            }
        }
        emit SensorRemoved(sensor);
    }

    /// @notice Update the stale-reading expiry window.
    /// @param newMaxAgeSeconds New max age in seconds.
    function setMaxAge(uint256 newMaxAgeSeconds) external onlyWriter {
        if (newMaxAgeSeconds == 0) revert InvalidMaxAge();
        maxAgeSeconds = newMaxAgeSeconds;
        emit MaxAgeUpdated(newMaxAgeSeconds);
    }

    /// @notice Update the anomaly spread threshold.
    /// @param newThresholdBps New threshold in basis points.
    function setAnomalyThreshold(uint256 newThresholdBps) external onlyWriter {
        anomalyThresholdBps = newThresholdBps;
        emit AnomalyThresholdUpdated(newThresholdBps);
    }

    /// @notice Submit a reading from an authorized sensor.
    /// @param humidityBps Relative humidity in basis points (0..10000).
    /// @param lwcMgM3 Liquid water content in mg/m3.
    /// @param timestamp The observation timestamp (must be fresh and not in the future).
    function submit(uint256 humidityBps, uint256 lwcMgM3, uint256 timestamp) external {
        if (!isAuthorized[msg.sender]) revert NotAuthorizedSensor();
        if (humidityBps > 10000) revert HumidityOutOfBounds(humidityBps);
        if (timestamp > block.timestamp) revert FutureTimestamp(timestamp, block.timestamp);
        uint256 age = block.timestamp - timestamp;
        if (age > maxAgeSeconds) revert StaleTimestamp(timestamp, block.timestamp);

        readings[msg.sender] = Reading({
            humidityBps: humidityBps,
            lwcMgM3: lwcMgM3,
            timestamp: timestamp,
            exists: true
        });

        emit ReadingSubmitted(msg.sender, humidityBps, lwcMgM3, timestamp);
    }

    /// @notice Returns the number of currently authorized sensors with a fresh reading.
    /// @return count Number of fresh active readings.
    function freshCount() public view returns (uint256 count) {
        uint256 len = sensors.length;
        for (uint256 i = 0; i < len; i++) {
            address sensor = sensors[i];
            if (!isAuthorized[sensor]) continue;
            Reading memory reading = readings[sensor];
            if (!reading.exists) continue;
            if (block.timestamp - reading.timestamp > maxAgeSeconds) continue;
            count++;
        }
    }

    /// @notice Computes trimmed-mean consensus over fresh readings.
    /// @dev Requires at least 5 fresh authorized readings. Drops the single highest and lowest humidity
    /// readings (one each) before averaging. Emits DewpointAnomaly when spread exceeds anomalyThresholdBps.
    /// Reverts if insufficient fresh readings exist (including when writers stop or feed is unset).
    /// @return humidityBps Trimmed-mean humidity in basis points.
    /// @return lwcMgM3 Trimmed-mean liquid water content in mg/m3.
    function consensus() external returns (uint256 humidityBps, uint256 lwcMgM3) {
        uint256 len = sensors.length;
        uint256[] memory humidities = new uint256[](len);
        uint256[] memory lwcs = new uint256[](len);
        uint256 count = 0;

        for (uint256 i = 0; i < len; i++) {
            address sensor = sensors[i];
            if (!isAuthorized[sensor]) continue;
            Reading memory reading = readings[sensor];
            if (!reading.exists) continue;
            if (block.timestamp - reading.timestamp > maxAgeSeconds) continue;
            humidities[count] = reading.humidityBps;
            lwcs[count] = reading.lwcMgM3;
            count++;
        }

        if (count < 5) revert InsufficientFreshSensors(count, 5);

        uint256 minIdx = 0;
        uint256 maxIdx = 0;
        for (uint256 i = 1; i < count; i++) {
            if (humidities[i] < humidities[minIdx]) {
                minIdx = i;
            }
            if (humidities[i] > humidities[maxIdx]) {
                maxIdx = i;
            }
        }

        // Ensure two distinct indices are dropped even if all values are equal.
        if (minIdx == maxIdx) {
            minIdx = 0;
            maxIdx = 1;
        }

        uint256 minH = humidities[minIdx];
        uint256 maxH = humidities[maxIdx];
        uint256 spread = maxH - minH;
        if (spread > anomalyThresholdBps) {
            emit DewpointAnomaly(spread, anomalyThresholdBps, minH, maxH);
        }

        uint256 sumH = 0;
        uint256 sumL = 0;
        uint256 used = 0;
        for (uint256 i = 0; i < count; i++) {
            if (i == minIdx || i == maxIdx) {
                continue;
            }
            sumH += humidities[i];
            sumL += lwcs[i];
            used++;
        }

        // used is count - 2; count >= 5 so used >= 3.
        humidityBps = sumH / used;
        lwcMgM3 = sumL / used;
    }
}
