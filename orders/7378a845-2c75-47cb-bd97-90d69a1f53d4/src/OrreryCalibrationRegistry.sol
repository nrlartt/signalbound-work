// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title OrreryCalibrationRegistry
/// @notice Records calibration sessions for an orrery, the clockwork model of the Solar System.
/// @dev Stores calibration history and supports per-planet latest-session lookup.
contract OrreryCalibrationRegistry {
    /// @notice A recorded calibration session.
    /// @param planetId The planet identifier (1-8).
    /// @param periodErrorPpm The measured period error in parts per million.
    /// @param gearRatioNum The gear ratio numerator tooth count.
    /// @param gearRatioDen The gear ratio denominator tooth count.
    /// @param conservator The conservator who recorded the session.
    /// @param calibratedAt The timestamp when the session was recorded.
    struct Calibration {
        uint8 planetId;
        int32 periodErrorPpm;
        uint16 gearRatioNum;
        uint16 gearRatioDen;
        address conservator;
        uint64 calibratedAt;
    }

    /// @notice The chief conservator who deployed the registry.
    address public immutable chiefConservator;

    /// @notice All recorded calibration sessions in chronological order.
    Calibration[] private _calibrations;

    /// @notice Stores index plus one of the newest calibration for each planet.
    mapping(uint8 => uint256) private _latestForPlanet;

    /// @notice Emitted when a calibration session is recorded.
    /// @param idx The index of the recorded calibration.
    /// @param planetId The planet identifier.
    /// @param periodErrorPpm The measured period error in parts per million.
    event CalibrationRecorded(uint256 indexed idx, uint8 indexed planetId, int32 periodErrorPpm);

    /// @notice Reverts when the planet identifier is outside the supported range.
    /// @param planetId The invalid planet identifier.
    error InvalidPlanetId(uint8 planetId);

    /// @notice Reverts when the period error is outside the supported range.
    /// @param periodErrorPpm The invalid period error.
    error InvalidPeriodError(int32 periodErrorPpm);

    /// @notice Reverts when a tooth count is outside the supported range.
    /// @param toothCount The invalid tooth count.
    error InvalidToothCount(uint16 toothCount);

    /// @notice Reverts when a calibration index does not exist.
    /// @param idx The requested calibration index.
    error CalibrationNotFound(uint256 idx);

    /// @notice Deploys the registry and records the deployer as chief conservator.
    constructor() {
        chiefConservator = msg.sender;
    }

    /// @notice Records a calibration session for a planet.
    /// @param planetId The planet identifier (1-8).
    /// @param periodErrorPpm The measured period error in parts per million (-5000 to 5000).
    /// @param gearRatioNum The gear ratio numerator tooth count (1-400).
    /// @param gearRatioDen The gear ratio denominator tooth count (1-400).
    /// @dev Reverts when any input is outside the accepted range. Records msg.sender and block timestamp.
    function recordCalibration(
        uint8 planetId,
        int32 periodErrorPpm,
        uint16 gearRatioNum,
        uint16 gearRatioDen
    ) external {
        if (planetId < 1 || planetId > 8) {
            revert InvalidPlanetId(planetId);
        }
        if (periodErrorPpm < -5000 || periodErrorPpm > 5000) {
            revert InvalidPeriodError(periodErrorPpm);
        }
        if (gearRatioNum < 1 || gearRatioNum > 400) {
            revert InvalidToothCount(gearRatioNum);
        }
        if (gearRatioDen < 1 || gearRatioDen > 400) {
            revert InvalidToothCount(gearRatioDen);
        }

        uint256 idx = _calibrations.length;
        _calibrations.push(
            Calibration({
                planetId: planetId,
                periodErrorPpm: periodErrorPpm,
                gearRatioNum: gearRatioNum,
                gearRatioDen: gearRatioDen,
                conservator: msg.sender,
                calibratedAt: uint64(block.timestamp)
            })
        );
        _latestForPlanet[planetId] = idx + 1;

        emit CalibrationRecorded(idx, planetId, periodErrorPpm);
    }

    /// @notice Returns the total number of recorded calibration sessions.
    /// @return count The number of recorded calibrations.
    function calibrationCount() external view returns (uint256 count) {
        return _calibrations.length;
    }

    /// @notice Returns a calibration session by its index.
    /// @param idx The calibration index.
    /// @return calibration The calibration record at the given index.
    function getCalibration(uint256 idx) external view returns (Calibration memory calibration) {
        if (idx >= _calibrations.length) {
            revert CalibrationNotFound(idx);
        }
        return _calibrations[idx];
    }

    /// @notice Returns the index plus one of the newest calibration for a planet.
    /// @param planetId The planet identifier.
    /// @return latestIdxPlusOne The index plus one of the newest calibration, or zero if none exists.
    function latestForPlanet(uint8 planetId) external view returns (uint256 latestIdxPlusOne) {
        return _latestForPlanet[planetId];
    }
}
