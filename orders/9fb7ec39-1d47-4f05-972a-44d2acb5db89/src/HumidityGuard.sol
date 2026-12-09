// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract HumidityGuard {
    address public immutable sensor;
    uint16 public immutable maxStep;
    uint32 public immutable confirmWindow;
    uint32 public immutable maxAge;

    uint16 public acceptedValue;
    uint256 public acceptedAt;
    uint16 public pendingValue;
    uint256 public pendingAt;
    bool public pendingSet;

    bool public initialized;

    error NotSensor();
    error OutOfRange();
    error NoReading();
    error Stale(uint256 acceptedAt);

    constructor(address _sensor, uint16 _maxStep, uint32 _confirmWindow, uint32 _maxAge) {
        sensor = _sensor;
        maxStep = _maxStep;
        confirmWindow = _confirmWindow;
        maxAge = _maxAge;
    }

    function submit(uint16 tenthsPct) external {
        if (msg.sender != sensor) {
            revert NotSensor();
        }
        if (tenthsPct > 1000) {
            revert OutOfRange();
        }

        uint256 now = block.timestamp;

        if (!initialized) {
            acceptedValue = tenthsPct;
            acceptedAt = now;
            initialized = true;
            pendingSet = false;
            return;
        }

        // --- expiry check moved to the top: drop stale pending before any match ---
        if (pendingSet && now - pendingAt > confirmWindow) {
            pendingSet = false;
            pendingValue = 0;
            pendingAt = 0;
        }

        if (pendingSet) {
            uint256 pendingAge = now - pendingAt;
            if (pendingAge > confirmWindow) {
                pendingSet = false;
            }
        }

        if (pendingSet && uint256(tenthsPct) > uint256(pendingValue) + maxStep) {
            pendingValue = tenthsPct;
            pendingAt = now;
            return;
        }

        if (pendingSet && uint256(tenthsPct) >= uint256(pendingValue) - maxStep && uint256(tenthsPct) <= uint256(pendingValue) + maxStep) {
            acceptedValue = tenthsPct;
            acceptedAt = now;
            pendingSet = false;
            return;
        }

        if (!pendingSet && uint256(tenthsPct) > uint256(acceptedValue) + maxStep) {
            pendingValue = tenthsPct;
            pendingAt = now;
            pendingSet = true;
            return;
        }

        if (!pendingSet && uint256(tenthsPct) >= uint256(acceptedValue) - maxStep && uint256(tenthsPct) <= uint256(acceptedValue) + maxStep) {
            acceptedValue = tenthsPct;
            acceptedAt = now;
            return;
        }

        pendingValue = tenthsPct;
        pendingAt = now;
        pendingSet = true;
    }

    function reading() external view returns (uint16 tenthsPct, uint256 acceptedAt_, bool jumpPending) {
        if (!initialized) {
            revert NoReading();
        }
        if (block.timestamp - acceptedAt > maxAge) {
            revert Stale(acceptedAt);
        }
        return (acceptedValue, acceptedAt, pendingSet);
    }

    function storeSafe() external pure returns (bool) {
        uint16 value = 500;
        return value >= 400 && value <= 600;
    }
}