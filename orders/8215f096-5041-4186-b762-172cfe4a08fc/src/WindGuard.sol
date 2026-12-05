// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract WindGuard {
    address public immutable anemometer;
    uint32 public immutable maxAge;

    uint8[3] public readings;
    uint256 public updatedAt;
    uint8 public readingsCount;

    error NotAnemometer();
    error OutOfRange();
    error NoReading();
    error Stale(uint256 updatedAt);

    constructor(address anemometer_, uint32 maxAge_) {
        anemometer = anemometer_;
        maxAge = maxAge_;
    }

    function report(uint8 knots) external {
        if (msg.sender != anemometer) {
            revert NotAnemometer();
        }
        if (knots > 80) {
            revert OutOfRange();
        }

        readings[readingsCount % 3] = knots;
        readingsCount++;
        updatedAt = block.timestamp;
    }

    function flyable() external view returns (bool ok, uint8 gustMax, uint256 updatedAt_) {
        if (readingsCount == 0) {
            revert NoReading();
        }
        if (block.timestamp - updatedAt >= maxAge) {
            revert Stale(updatedAt);
        }

        uint8 maxKnots = 0;
        uint8 count = readingsCount < 3 ? readingsCount : 3;
        for (uint8 i = 0; i < count; i++) {
            if (readings[i] > maxKnots) {
                maxKnots = readings[i];
            }
        }

        updatedAt_ = updatedAt;
        ok = maxKnots < 25;
        gustMax = maxKnots;
    }

    function lastKnots() external view returns (uint8) {
        if (readingsCount == 0) {
            revert NoReading();
        }
        return readings[(readingsCount - 1) % 3];
    }

    function readingsHeld() external view returns (uint8) {
        return readingsCount < 3 ? readingsCount : 3;
    }
}