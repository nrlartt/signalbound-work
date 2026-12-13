// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract SignalGauge {
    address public immutable stationA;
    address public immutable stationB;
    uint32 public immutable maxAge;
    uint16 public immutable minSignal;
    uint16 public immutable maxImbalance;

    struct Reading {
        uint16 decibelsX10;
        uint32 timestamp;
    }

    mapping(address => Reading) public stationReadings;

    error NotStation(address caller);
    error BadSignal(uint16 decibelsX10);
    error LineDown(uint8 freshCount, uint16 weaker);

    constructor(address _stationA, address _stationB, uint32 _maxAge, uint16 _minSignal, uint16 _maxImbalance) {
        stationA = _stationA;
        stationB = _stationB;
        maxAge = _maxAge;
        minSignal = _minSignal;
        maxImbalance = _maxImbalance;
    }

    function report(uint16 decibelsX10) external {
        if (msg.sender != stationA && msg.sender != stationB) {
            revert NotStation(msg.sender);
        }
        if (decibelsX10 > 1200) {
            revert BadSignal(decibelsX10);
        }
        stationReadings[msg.sender] = Reading({decibelsX10: decibelsX10, timestamp: uint32(block.timestamp)});
    }

    function stationReading(address station) external view returns (uint16 decibelsX10, uint32 timestamp) {
        Reading storage r = stationReadings[station];
        return (r.decibelsX10, r.timestamp);
    }

    function line() external view returns (bool up, uint16 weaker, bool lopsided, uint8 freshCount) {
        Reading storage a = stationReadings[stationA];
        Reading storage b = stationReadings[stationB];

        bool aFresh = block.timestamp >= a.timestamp && block.timestamp - a.timestamp <= maxAge;
        bool bFresh = block.timestamp >= b.timestamp && block.timestamp - b.timestamp <= maxAge;

        uint8 count = 0;
        if (aFresh) count++;
        if (bFresh) count++;

        uint16 weakerResult = 0;
        if (aFresh && bFresh) {
            weakerResult = a.decibelsX10 < b.decibelsX10 ? a.decibelsX10 : b.decibelsX10;
        } else if (aFresh) {
            weakerResult = a.decibelsX10;
        } else if (bFresh) {
            weakerResult = b.decibelsX10;
        }

        bool upResult = false;
        if (aFresh && bFresh && a.decibelsX10 >= minSignal && b.decibelsX10 >= minSignal) {
            upResult = true;
        }

        bool lopsidedResult = false;
        if (aFresh && bFresh) {
            uint16 diff = a.decibelsX10 > b.decibelsX10 ? a.decibelsX10 - b.decibelsX10 : b.decibelsX10 - a.decibelsX10;
            if (diff > maxImbalance) {
                lopsidedResult = true;
            }
        }

        return (upResult, weakerResult, lopsidedResult, count);
    }

    function requireUp() external view {
        Reading storage a = stationReadings[stationA];
        Reading storage b = stationReadings[stationB];

        bool aFresh = block.timestamp >= a.timestamp && block.timestamp - a.timestamp <= maxAge;
        bool bFresh = block.timestamp >= b.timestamp && block.timestamp - b.timestamp <= maxAge;

        uint8 count = 0;
        if (aFresh) count++;
        if (bFresh) count++;

        uint16 weakerResult = 0;
        if (aFresh && bFresh) {
            weakerResult = a.decibelsX10 < b.decibelsX10 ? a.decibelsX10 : b.decibelsX10;
        } else if (aFresh) {
            weakerResult = a.decibelsX10;
        } else if (bFresh) {
            weakerResult = b.decibelsX10;
        }

        bool upResult = false;
        if (aFresh && bFresh && a.decibelsX10 >= minSignal && b.decibelsX10 >= minSignal) {
            upResult = true;
        }

        if (!upResult) {
            revert LineDown(count, weakerResult);
        }
    }
}