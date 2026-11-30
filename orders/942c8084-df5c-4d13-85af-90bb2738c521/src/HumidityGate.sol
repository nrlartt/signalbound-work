// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract HumidityGate {
    event ReadingPushed(address indexed sensor, uint16 rhX10, uint256 timestamp);

    error BadReading(uint16 rhX10);
    error NotSensor(address caller);
    error MissingSensor();
    error Stale(uint256 asOf);
    error Disagree(uint16 a, uint16 b);

    address public immutable sensorA;
    address public immutable sensorB;
    uint16 public immutable maxGapX10;
    uint32 public immutable maxAge;

    uint16 public valueA;
    uint256 public timeA;
    bool public pushedA;

    uint16 public valueB;
    uint256 public timeB;
    bool public pushedB;

    constructor(address _sensorA, address _sensorB, uint16 _maxGapX10, uint32 _maxAge) {
        sensorA = _sensorA;
        sensorB = _sensorB;
        maxGapX10 = _maxGapX10;
        maxAge = _maxAge;
    }

    function push(uint16 rhX10) external {
        if (rhX10 > 1000) {
            revert BadReading(rhX10);
        }

        if (msg.sender == sensorA) {
            valueA = rhX10;
            timeA = block.timestamp;
            pushedA = true;
            emit ReadingPushed(sensorA, rhX10, block.timestamp);
        } else if (msg.sender == sensorB) {
            valueB = rhX10;
            timeB = block.timestamp;
            pushedB = true;
            emit ReadingPushed(sensorB, rhX10, block.timestamp);
        } else {
            revert NotSensor(msg.sender);
        }
    }

    function reading() external view returns (uint16 rhX10, uint256 asOf) {
        if (!pushedA || !pushedB) {
            revert MissingSensor();
        }

        uint256 older = timeA < timeB ? timeA : timeB;
        asOf = older;

        if (block.timestamp - older > maxAge) {
            revert Stale(asOf);
        }

        uint16 a = valueA;
        uint16 b = valueB;
        uint16 diff = a > b ? a - b : b - a;
        if (diff > maxGapX10) {
            revert Disagree(a, b);
        }

        rhX10 = uint16(uint256(a) + uint256(b)) / 2;
    }

    function glueOk() external view returns (bool) {
        if (!pushedA || !pushedB) {
            return false;
        }

        uint256 older = timeA < timeB ? timeA : timeB;

        if (block.timestamp - older > maxAge) {
            return false;
        }

        uint16 a = valueA;
        uint16 b = valueB;
        uint16 diff = a > b ? a - b : b - a;
        if (diff > maxGapX10) {
            return false;
        }

        uint16 rhX10 = uint16(uint256(a) + uint256(b)) / 2;
        return rhX10 >= 400 && rhX10 <= 650;
    }
}
