// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract RadonCleanroomOracle {
    address public steward;
    uint256 public maxAgeSeconds;
    uint256 public safetyLimit;

    struct Monitor {
        bool active;
        uint256 weight;
    }
    struct Reading {
        uint256 radon; // mBq/m3
        int256 pressure; // Pa
        uint256 timestamp;
    }

    mapping(address => Monitor) public monitors;
    address[] public monitorList;
    mapping(address => Reading) public readings;

    event MonitorRegistered(address indexed monitor, uint256 weight);
    event MonitorDeactivated(address indexed monitor);
    event ReadingSubmitted(address indexed monitor, uint256 radon, int256 pressure, uint256 timestamp);
    event ConsensusComputed(uint256 radon, int256 pressure, uint256 freshCount);
    event RadonExcursion(uint256 radon, uint256 safetyLimit);

    error NotSteward();
    error MonitorNotActive();
    error StaleReading();
    error InsufficientFreshMonitors(uint256 got, uint256 required);
    error InvalidTimestamp();

    modifier onlySteward() {
        if (msg.sender != steward) revert NotSteward();
        _;
    }

    constructor(address _steward, uint256 _maxAgeSeconds, uint256 _safetyLimit) {
        steward = _steward;
        maxAgeSeconds = _maxAgeSeconds;
        safetyLimit = _safetyLimit;
    }

    function registerMonitor(address monitor, uint256 weight) external onlySteward {
        if (!monitors[monitor].active) {
            monitorList.push(monitor);
        }
        monitors[monitor] = Monitor({active: true, weight: weight});
        emit MonitorRegistered(monitor, weight);
    }

    function deactivateMonitor(address monitor) external onlySteward {
        monitors[monitor].active = false;
        emit MonitorDeactivated(monitor);
    }

    function setMaxAge(uint256 _maxAgeSeconds) external onlySteward {
        maxAgeSeconds = _maxAgeSeconds;
    }

    function submitReading(uint256 radon, int256 pressure, uint256 timestamp) external {
        if (!monitors[msg.sender].active) revert MonitorNotActive();
        if (timestamp > block.timestamp) revert InvalidTimestamp();
        readings[msg.sender] = Reading({radon: radon, pressure: pressure, timestamp: timestamp});
        emit ReadingSubmitted(msg.sender, radon, pressure, timestamp);
    }

    function isFresh(address monitor) public view returns (bool) {
        Reading memory r = readings[monitor];
        if (r.timestamp == 0) return false;
        if (block.timestamp - r.timestamp > maxAgeSeconds) return false;
        return true;
    }

    function consensus() public returns (uint256 radonConsensus, int256 pressureConsensus) {
        // collect fresh active monitors
        address[] memory fresh = new address[](monitorList.length);
        uint256 n = 0;
        for (uint256 i = 0; i < monitorList.length; i++) {
            address m = monitorList[i];
            if (monitors[m].active && isFresh(m)) {
                fresh[n] = m;
                n++;
            }
        }
        if (n < 4) revert InsufficientFreshMonitors(n, 4);

        // weighted median for radon
        radonConsensus = weightedMedianRadon(fresh, n);
        pressureConsensus = weightedMedianPressure(fresh, n);

        emit ConsensusComputed(radonConsensus, pressureConsensus, n);
        if (radonConsensus > safetyLimit) {
            emit RadonExcursion(radonConsensus, safetyLimit);
        }
    }

    function weightedMedianRadon(address[] memory fresh, uint256 n) internal view returns (uint256) {
        // sort by radon value
        uint256[] memory vals = new uint256[](n);
        uint256[] memory wts = new uint256[](n);
        for (uint256 i = 0; i < n; i++) {
            vals[i] = readings[fresh[i]].radon;
            wts[i] = monitors[fresh[i]].weight;
        }
        // bubble sort
        for (uint256 i = 0; i < n; i++) {
            for (uint256 j = i + 1; j < n; j++) {
                if (vals[j] < vals[i]) {
                    (vals[i], vals[j]) = (vals[j], vals[i]);
                    (wts[i], wts[j]) = (wts[j], wts[i]);
                }
            }
        }
        uint256 totalW = 0;
        for (uint256 i = 0; i < n; i++) totalW += wts[i];
        uint256 half = (totalW + 1) / 2;
        uint256 acc = 0;
        for (uint256 i = 0; i < n; i++) {
            acc += wts[i];
            if (acc >= half) return vals[i];
        }
        return vals[n - 1];
    }

    function weightedMedianPressure(address[] memory fresh, uint256 n) internal view returns (int256) {
        int256[] memory vals = new int256[](n);
        uint256[] memory wts = new uint256[](n);
        for (uint256 i = 0; i < n; i++) {
            vals[i] = readings[fresh[i]].pressure;
            wts[i] = monitors[fresh[i]].weight;
        }
        for (uint256 i = 0; i < n; i++) {
            for (uint256 j = i + 1; j < n; j++) {
                if (vals[j] < vals[i]) {
                    (vals[i], vals[j]) = (vals[j], vals[i]);
                    (wts[i], wts[j]) = (wts[j], wts[i]);
                }
            }
        }
        uint256 totalW = 0;
        for (uint256 i = 0; i < n; i++) totalW += wts[i];
        uint256 half = (totalW + 1) / 2;
        uint256 acc = 0;
        for (uint256 i = 0; i < n; i++) {
            acc += wts[i];
            if (acc >= half) return vals[i];
        }
        return vals[n - 1];
    }
}
