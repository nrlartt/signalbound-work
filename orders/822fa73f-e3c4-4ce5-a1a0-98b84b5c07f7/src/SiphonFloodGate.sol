// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title SiphonFloodGate
/// @notice Coordinates flood-closure interlocks for three karst walkways.
contract SiphonFloodGate {
    enum Walkway {
        LowerGallery,
        RiverBridge,
        SiphonOverlook
    }

    error NotOperator(address caller);
    error InvalidWalkway(uint8 walkway);
    error InvalidThreshold();

    event ThresholdsUpdated(
        uint8 indexed walkway,
        uint256 stageThresholdMm,
        uint256 turbidityCeilingNtu
    );
    event SafetyInterlockTripped(
        uint8 indexed walkway,
        uint256 stageMm,
        uint256 turbidityNtu,
        string reason
    );
    event FloodLockSet(uint8 indexed walkway, bool locked);

    address[3] public operators;
    uint256[3] public stageThresholdMm;
    uint256[3] public turbidityCeilingNtu;
    bool[3] public floodLocked;

    constructor(address[3] memory operators_) {
        for (uint256 i = 0; i < 3; i++) {
            operators[i] = operators_[i];
            stageThresholdMm[i] = 1000;
            turbidityCeilingNtu[i] = 50;
        }
    }

    modifier onlyOperator(uint8 walkway) {
        if (msg.sender != operators[walkway]) revert NotOperator(msg.sender);
        _;
    }

    function setThresholds(
        uint8 walkway,
        uint256 stageThreshold,
        uint256 turbidityCeiling
    ) external onlyOperator(walkway) {
        if (walkway >= 3) revert InvalidWalkway(walkway);
        if (stageThreshold == 0 || turbidityCeiling == 0) revert InvalidThreshold();
        stageThresholdMm[walkway] = stageThreshold;
        turbidityCeilingNtu[walkway] = turbidityCeiling;
        emit ThresholdsUpdated(walkway, stageThreshold, turbidityCeiling);
    }

    function reportConditions(
        uint8 walkway,
        uint256 stageMm,
        uint256 turbidityNtu
    ) external onlyOperator(walkway) {
        if (walkway >= 3) revert InvalidWalkway(walkway);

        bool stageExceeded = stageMm > stageThresholdMm[walkway];
        bool turbidityExceeded = turbidityNtu > turbidityCeilingNtu[walkway];

        if (stageExceeded || turbidityExceeded) {
            if (!floodLocked[walkway]) {
                floodLocked[walkway] = true;
                emit FloodLockSet(walkway, true);
            }
            string memory reason = stageExceeded && turbidityExceeded
                ? "stage and turbidity exceeded"
                : stageExceeded
                    ? "stage exceeded"
                    : "turbidity exceeded";
            emit SafetyInterlockTripped(walkway, stageMm, turbidityNtu, reason);
        }
    }

    function clearFloodLock(uint8 walkway) external onlyOperator(walkway) {
        if (walkway >= 3) revert InvalidWalkway(walkway);
        floodLocked[walkway] = false;
        emit FloodLockSet(walkway, false);
    }
}
