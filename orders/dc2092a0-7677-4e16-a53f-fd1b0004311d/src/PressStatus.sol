// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract PressStatus {
    address[3] public reporters;
    uint32 public maxAge;

    struct Report {
        bool up;
        uint16 queueLength;
        uint40 timestamp;
    }

    mapping(address => Report) public latest;

    event Reported(address indexed reporter, bool up, uint16 queueLength, uint40 timestamp);

    error NotReporter(address reporter);
    error QueueTooLong(uint16 queueLength);
    error PressOffline(uint8 freshReports);
    error QueueFull(uint16 maxQueue);
    error DuplicateReporter(address reporter);
    error ZeroReporter();

    constructor(address[3] memory _reporters, uint32 _maxAge) {
        if (_reporters[0] == address(0) || _reporters[1] == address(0) || _reporters[2] == address(0)) {
            revert ZeroReporter();
        }
        if (_reporters[0] == _reporters[1] || _reporters[0] == _reporters[2] || _reporters[1] == _reporters[2]) {
            revert DuplicateReporter(_reporters[0] == _reporters[1] ? _reporters[0] : (_reporters[0] == _reporters[2] ? _reporters[0] : _reporters[1]));
        }
        reporters[0] = _reporters[0];
        reporters[1] = _reporters[1];
        reporters[2] = _reporters[2];
        maxAge = _maxAge;
    }

    function isReporter(address reporter) public view returns (bool) {
        for (uint8 i = 0; i < 3; i++) {
            if (reporters[i] == reporter) {
                return true;
            }
        }
        return false;
    }

    function report(bool up, uint16 queueLength) public {
        if (!isReporter(msg.sender)) {
            revert NotReporter(msg.sender);
        }
        if (queueLength > 500) {
            revert QueueTooLong(queueLength);
        }
        latest[msg.sender] = Report({up: up, queueLength: queueLength, timestamp: uint40(block.timestamp)});
        emit Reported(msg.sender, up, queueLength, uint40(block.timestamp));
    }

    function status() public view returns (bool online, uint8 freshReports, uint16 maxQueue) {
        uint40 now = uint40(block.timestamp);
        uint8 count = 0;
        uint16 maxQ = 0;
        uint8 upCount = 0;

        for (uint8 i = 0; i < 3; i++) {
            Report storage r = latest[reporters[i]];
            if (r.timestamp != 0 && now - r.timestamp <= maxAge) {
                count++;
                if (r.up) {
                    upCount++;
                    if (r.queueLength > maxQ) {
                        maxQ = r.queueLength;
                    }
                }
            }
        }

        online = upCount >= 2;
        freshReports = count;
        maxQueue = maxQ;
    }

    function requireOnline(uint16 maxAcceptableQueue) public view {
        (bool online, uint8 freshReports, uint16 maxQueue) = status();
        if (!online) {
            revert PressOffline(freshReports);
        }
        if (maxQueue > maxAcceptableQueue) {
            revert QueueFull(maxQueue);
        }
    }
}