// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";

contract MockTimer {
    address public owner;

    constructor() {
        owner = msg.sender;
    }

    function postBeat(address feed, uint16 periodTenths) external {
        PendulumBeat(feed).post(periodTenths);
    }
}

contract PendulumBeat {
    address public immutable timer;
    uint32 public immutable maxAge;
    uint16 public immutable maxStepTenths;

    uint16 public periodTenths;
    uint48 public postedAt;
    bool public hasPosted;

    error NotTimer();
    error PeriodOutOfRange(uint16 periodTenths);
    error StepTooLarge(uint256 delta);
    error NoPost();
    error Stale(uint256 postedAt);

    constructor(address _timer, uint32 _maxAge, uint16 _maxStepTenths) {
        timer = _timer;
        maxAge = _maxAge;
        maxStepTenths = _maxStepTenths;
    }

    function post(uint16 periodTenths_) external {
        if (msg.sender != timer) {
            revert NotTimer();
        }
        if (periodTenths_ < 800 || periodTenths_ > 1400) {
            revert PeriodOutOfRange(periodTenths_);
        }
        if (hasPosted) {
            uint256 delta =
                periodTenths_ > periodTenths
                    ? uint256(periodTenths_) - uint256(periodTenths)
                    : uint256(periodTenths) - uint256(periodTenths_);
            if (delta > maxStepTenths) {
                revert StepTooLarge(delta);
            }
        }
        periodTenths = periodTenths_;
        postedAt = uint48(block.timestamp);
        hasPosted = true;
    }

    function latestBeat() external view returns (uint16 periodTenths_, uint48 postedAt_) {
        if (!hasPosted) {
            revert NoPost();
        }
        if (block.timestamp - uint256(postedAt) > maxAge) {
            revert Stale(uint256(postedAt));
        }
        return (periodTenths, postedAt);
    }

    function inBeat() external view returns (bool) {
        if (!hasPosted) {
            return false;
        }
        if (block.timestamp - uint256(postedAt) > maxAge) {
            return false;
        }
        return periodTenths >= 980 && periodTenths <= 1020;
    }
}