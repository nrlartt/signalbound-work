// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;



contract IceGuard {
    address public immutable probe;
    int16 public immutable warmAt;
    int16 public immutable coolAt;
    uint32 public immutable maxAge;

    bool public needsCooling;
    int16 public lastTenthsC;
    uint256 public updatedAt;
    uint256 public flipsCount;

    bool public initialized;

    error BadThresholds();
    error NotProbe();
    error OutOfRange();
    error NoReading();
    error Stale(uint256 updatedAt);

    constructor(address _probe, int16 _warmAt, int16 _coolAt, uint32 _maxAge) {
        if (_coolAt >= _warmAt) {
            revert BadThresholds();
        }
        probe = _probe;
        warmAt = _warmAt;
        coolAt = _coolAt;
        maxAge = _maxAge;
    }

    function report(int16 tenthsC) external {
        if (msg.sender != probe) {
            revert NotProbe();
        }
        if (tenthsC < -200 || tenthsC > 100) {
            revert OutOfRange();
        }

        bool previous = needsCooling;
        if (tenthsC >= warmAt) {
            needsCooling = true;
        } else if (tenthsC <= coolAt) {
            needsCooling = false;
        }

        if (previous != needsCooling) {
            flipsCount += 1;
        }

        lastTenthsC = tenthsC;
        updatedAt = block.timestamp;
        initialized = true;
    }

    function status() external view returns (bool needsCooling_, int16 lastTenthsC_, uint256 updatedAt_) {
        if (!initialized) {
            revert NoReading();
        }
        if (block.timestamp - updatedAt > maxAge) {
            revert Stale(updatedAt);
        }
        return (needsCooling, lastTenthsC, updatedAt);
    }

    function flips() external view returns (uint256) {
        return flipsCount;
    }
}
