// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract VatSmoother {
    address public immutable probe;
    uint32 public immutable maxAge;

    uint16 public smoothed;
    uint256 public updatedAt;
    uint16 public rawLastReading;
    bool public reported;

    error NotProbe();
    error OutOfRange();
    error NeverReported();
    error Stale(uint256 updatedAt);

    constructor(address _probe, uint32 _maxAge) {
        require(_probe != address(0), "probe cannot be zero");
        probe = _probe;
        maxAge = _maxAge;
    }

    function report(uint16 tenthsC) external {
        if (msg.sender != probe) {
            revert NotProbe();
        }
        if (tenthsC < 100 || tenthsC > 900) {
            revert OutOfRange();
        }
        rawLastReading = tenthsC;
        if (!reported) {
            smoothed = tenthsC;
        } else {
            smoothed = uint16((uint256(3 * smoothed) + uint256(tenthsC)) / 4);
        }
        updatedAt = block.timestamp;
        reported = true;
    }

    function smoothedNow() external view returns (uint16 value, uint256 updatedAt_) {
        if (!reported) {
            revert NeverReported();
        }
        if (block.timestamp - updatedAt > maxAge) {
            revert Stale(updatedAt);
        }
        value = smoothed;
        updatedAt_ = updatedAt;
    }

    function rawLast() external view returns (uint16) {
        if (!reported) {
            revert NeverReported();
        }
        return rawLastReading;
    }

    function inDyeRange() external view returns (bool) {
        if (!reported) {
            revert NeverReported();
        }
        if (block.timestamp - updatedAt > maxAge) {
            revert Stale(updatedAt);
        }
        return smoothed >= 600 && smoothed <= 800;
    }
}