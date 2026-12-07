// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract TwinFog {
    address public immutable north;
    address public immutable south;
    uint32 public immutable maxAge;
    uint32 public immutable maxSpread;

    mapping(address => uint32) public metres;
    mapping(address => uint256) public at;

    error NotSensor(address sensor);
    error OutOfRange(uint32 metres);
    error Missing(address sensor);
    error Stale(address sensor, uint256 at);
    error Disagree(uint32 a, uint32 b);

    constructor(address _north, address _south, uint32 _maxAge, uint32 _maxSpread) {
        north = _north;
        south = _south;
        maxAge = _maxAge;
        maxSpread = _maxSpread;
    }

    function report(uint32 _metres) external {
        if (msg.sender != north && msg.sender != south) {
            revert NotSensor(msg.sender);
        }
        if (_metres > 20000) {
            revert OutOfRange(_metres);
        }
        metres[msg.sender] = _metres;
        at[msg.sender] = block.timestamp;
    }

    function visibility() external view returns (uint32 metres_, uint8 hornSeconds, uint256 oldestAt_) {
        if (at[north] == 0) {
            revert Missing(north);
        }
        if (at[south] == 0) {
            revert Missing(south);
        }
        uint256 ageNorth = block.timestamp - at[north];
        uint256 ageSouth = block.timestamp - at[south];
        if (ageNorth > maxAge) {
            revert Stale(north, at[north]);
        }
        if (ageSouth > maxAge) {
            revert Stale(south, at[south]);
        }
        uint32 a = metres[north];
        uint32 b = metres[south];
        if (a > b ? a - b > maxSpread : b - a > maxSpread) {
            revert Disagree(a, b);
        }
        metres_ = a < b ? a : b;
        if (metres_ < 1000) {
            hornSeconds = 30;
        } else if (metres_ < 2000) {
            hornSeconds = 60;
        } else {
            hornSeconds = 0;
        }
        oldestAt_ = at[north] < at[south] ? at[north] : at[south];
    }

    function rawOf(address sensor) external view returns (uint32 metres_, uint256 at_) {
        metres_ = metres[sensor];
        at_ = at[sensor];
    }
}
