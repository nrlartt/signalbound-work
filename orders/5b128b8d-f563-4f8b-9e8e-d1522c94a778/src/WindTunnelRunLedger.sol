// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title WindTunnelRunLedger
/// @notice Stores wind tunnel run records on Sepolia.
contract WindTunnelRunLedger {
    error ZeroModelCode();
    error AirspeedOutOfRange();
    error AngleOutOfRange();
    error DragOutOfRange();

    event RunRecorded(uint256 indexed idx, bytes8 indexed modelCode, uint16 airspeedDmS);

    address public tunnelSupervisor;

    struct Run {
        bytes8 modelCode;
        uint16 airspeedDmS;
        int16 angleOfAttackX10;
        uint16 dragCoefficientX10000;
        address engineer;
        uint64 runAt;
    }

    Run[] private _runs;
    mapping(bytes8 => uint256[]) private _runsByModel;

    constructor() {
        tunnelSupervisor = msg.sender;
    }

    function recordRun(
        bytes8 modelCode,
        uint16 airspeedDmS,
        int16 angleOfAttackX10,
        uint16 dragCoefficientX10000
    ) external {
        if (modelCode == bytes8(0)) revert ZeroModelCode();
        if (airspeedDmS < 10 || airspeedDmS > 1200) revert AirspeedOutOfRange();
        if (angleOfAttackX10 < -300 || angleOfAttackX10 > 300) revert AngleOutOfRange();
        if (dragCoefficientX10000 < 1 || dragCoefficientX10000 > 20000) revert DragOutOfRange();

        uint256 idx = _runs.length;
        _runs.push(Run({
            modelCode: modelCode,
            airspeedDmS: airspeedDmS,
            angleOfAttackX10: angleOfAttackX10,
            dragCoefficientX10000: dragCoefficientX10000,
            engineer: msg.sender,
            runAt: uint64(block.timestamp)
        }));
        _runsByModel[modelCode].push(idx);

        emit RunRecorded(idx, modelCode, airspeedDmS);
    }

    function runCount() external view returns (uint256) {
        return _runs.length;
    }

    function getRun(uint256 idx) external view returns (Run memory) {
        return _runs[idx];
    }

    function runsForModel(bytes8 modelCode) external view returns (uint256[] memory) {
        return _runsByModel[modelCode];
    }
}
