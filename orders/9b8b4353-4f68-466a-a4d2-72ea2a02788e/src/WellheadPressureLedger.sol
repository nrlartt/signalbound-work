// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract WellheadPressureLedger {
    error InvalidLimit();
    error Unauthorized();
    error InvalidWellId();
    error InvalidPressure();

    struct PressureSample {
        uint16 pressureBarX10;
        uint16 tempC;
        uint16 flowKgS;
        uint64 timestamp;
    }

    address public engineer;
    uint16 public overpressureBarX10;
    mapping(uint8 => PressureSample) public latest;
    mapping(uint8 => uint256) public sampleCount;

    event WellSampled(uint8 indexed wellId, uint16 pressureBarX10, uint16 tempC, bool reliefTriggered);

    constructor(uint16 overpressureBarX10_) {
        if (overpressureBarX10_ < 120 || overpressureBarX10_ > 350) revert InvalidLimit();
        engineer = msg.sender;
        overpressureBarX10 = overpressureBarX10_;
    }

    modifier onlyEngineer() {
        if (msg.sender != engineer) revert Unauthorized();
        _;
    }

    function logPressure(uint8 wellId, uint16 pressureBarX10, uint16 tempC, uint16 flowKgS) external onlyEngineer {
        if (wellId < 1 || wellId > 24) revert InvalidWellId();
        if (pressureBarX10 < 10 || pressureBarX10 > 500) revert InvalidPressure();
        bool reliefTriggered = pressureBarX10 > overpressureBarX10;
        latest[wellId] = PressureSample({
            pressureBarX10: pressureBarX10,
            tempC: tempC,
            flowKgS: flowKgS,
            timestamp: uint64(block.timestamp)
        });
        sampleCount[wellId] += 1;
        emit WellSampled(wellId, pressureBarX10, tempC, reliefTriggered);
    }

    function latestSample(uint8 wellId) external view returns (PressureSample memory) {
        return latest[wellId];
    }

    function needsRelief(uint8 wellId) external view returns (bool) {
        return latest[wellId].pressureBarX10 > overpressureBarX10;
    }

    function updateOverpressureLimit(uint16 nextBarX10) external onlyEngineer {
        if (nextBarX10 < 120 || nextBarX10 > 350) revert InvalidLimit();
        overpressureBarX10 = nextBarX10;
    }
}
