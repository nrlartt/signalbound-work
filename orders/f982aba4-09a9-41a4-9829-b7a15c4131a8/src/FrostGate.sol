// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract FrostGate {
    address public immutable probe;
    uint32 public immutable maxAge;

    bool public frost;
    uint256 public updatedAt;
    uint8 public _warmStreak;
    int16 public lastReadingValue;
    bool public reported;

    error NotProbe();
    error OutOfRange();
    error NeverReported();
    error Stale(uint256 updatedAt);

    constructor(address _probe, uint32 _maxAge) {
        probe = _probe;
        maxAge = _maxAge;
    }

    function report(int16 tenthsC) external {
        if (msg.sender != probe) {
            revert NotProbe();
        }
        if (tenthsC < -300 || tenthsC > 400) {
            revert OutOfRange();
        }

        lastReadingValue = tenthsC;
        updatedAt = block.timestamp;
        reported = true;

        if (frost) {
            if (tenthsC >= 20) {
                _warmStreak++;
                if (_warmStreak == 2) {
                    frost = false;
                    _warmStreak = 0;
                }
            } else if (tenthsC <= -10) {
                _warmStreak = 0;
            } else {
                _warmStreak = 0;
            }
        } else {
            if (tenthsC <= -10) {
                frost = true;
                _warmStreak = 0;
            } else {
                _warmStreak = 0;
            }
        }
    }

    function frostNow() external view returns (bool frostFlag, uint256 updatedAtTime) {
        if (!reported) {
            revert NeverReported();
        }
        if (block.timestamp - updatedAt > maxAge) {
            revert Stale(updatedAt);
        }
        return (frost, updatedAt);
    }

    function lastReading() external view returns (int16) {
        if (!reported) {
            revert NeverReported();
        }
        return lastReadingValue;
    }

    function warmStreak() external view returns (uint8) {
        return _warmStreak;
    }
}
