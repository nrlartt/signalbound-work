// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract CryoTelemetryRegistry {
    address public operator;
    uint32 public warmThresholdMilliK;

    struct CryoReading {
        uint64 timestamp;
        uint32 stage4K_mK;
        uint32 vacuumMicroPa;
        uint16 compressorW;
    }

    mapping(uint8 => CryoReading) public latestReading;
    mapping(uint8 => uint256) public dishReadingCount;

    error InvalidThreshold();
    error InvalidDishId();
    error InvalidStageTemp();
    error NotOperator();

    event CryoRecorded(
        uint8 indexed dishId,
        uint32 stage4K_mK,
        uint32 vacuumMicroPa,
        bool warmAlert
    );

    event ThresholdUpdated(uint32 oldThresholdMilliK, uint32 newThresholdMilliK);

    constructor(uint32 _warmThresholdMilliK) {
        if (_warmThresholdMilliK < 4200 || _warmThresholdMilliK > 15000) {
            revert InvalidThreshold();
        }
        operator = msg.sender;
        warmThresholdMilliK = _warmThresholdMilliK;
    }

    function recordCryo(
        uint8 dishId,
        uint32 stage4K_mK,
        uint32 vacuumMicroPa,
        uint16 compressorW
    ) external {
        if (msg.sender != operator) {
            revert NotOperator();
        }
        if (dishId < 1 || dishId > 32) {
            revert InvalidDishId();
        }
        if (stage4K_mK == 0 || stage4K_mK > 300000) {
            revert InvalidStageTemp();
        }

        bool warmAlert = stage4K_mK > warmThresholdMilliK;

        latestReading[dishId] = CryoReading({
            timestamp: uint64(block.timestamp),
            stage4K_mK: stage4K_mK,
            vacuumMicroPa: vacuumMicroPa,
            compressorW: compressorW
        });

        dishReadingCount[dishId] += 1;

        emit CryoRecorded(dishId, stage4K_mK, vacuumMicroPa, warmAlert);
    }

    function getLatest(uint8 dishId) external view returns (uint64 timestamp, uint32 stage4K_mK, uint32 vacuumMicroPa, uint16 compressorW) {
        CryoReading storage r = latestReading[dishId];
        return (r.timestamp, r.stage4K_mK, r.vacuumMicroPa, r.compressorW);
    }

    function checkWarm(uint8 dishId) external view returns (bool warm) {
        return latestReading[dishId].stage4K_mK > warmThresholdMilliK;
    }

    function setWarmThreshold(uint32 nextMilliK) external {
        if (msg.sender != operator) {
            revert NotOperator();
        }
        if (nextMilliK < 4200 || nextMilliK > 15000) {
            revert InvalidThreshold();
        }
        uint32 oldThreshold = warmThresholdMilliK;
        warmThresholdMilliK = nextMilliK;
        emit ThresholdUpdated(oldThreshold, nextMilliK);
    }
}
