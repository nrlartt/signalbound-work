// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract KarstTurbidityOracle {
    address public steward;
    uint256 public maxStaleSec;
    uint256 public surgeTriggerTenths;

    address[5] public probes;
    mapping(address => bool) public allowed;

    struct Reading {
        uint256 turbidityTenths;
        uint256 temperatureHundredths;
        uint256 timestamp;
    }
    mapping(address => Reading) public readings;

    event ProbeAllowed(address indexed probe);
    event ProbeRevoked(address indexed probe);
    event TelemetryIngested(address indexed probe, uint256 turbidityTenths, uint256 temperatureHundredths, uint256 timestamp);
    event FlashFloodSurge(uint256 medianTurbidityTenths, uint256 triggerTenths);

    error NotSteward();
    error ProbeNotAllowed();
    error StaleReading();
    error InsufficientFreshProbes();
    error InvalidProbe();

    modifier onlySteward() {
        if (msg.sender != steward) revert NotSteward();
        _;
    }

    constructor(address[5] memory _probes, uint256 _maxStaleSec, uint256 _surgeTriggerTenths) {
        steward = msg.sender;
        maxStaleSec = _maxStaleSec;
        surgeTriggerTenths = _surgeTriggerTenths;
        for (uint256 i = 0; i < 5; i++) {
            probes[i] = _probes[i];
            if (_probes[i] != address(0)) {
                allowed[_probes[i]] = true;
                emit ProbeAllowed(_probes[i]);
            }
        }
    }

    function setMaxStaleSec(uint256 v) external onlySteward {
        maxStaleSec = v;
    }

    function setSurgeTrigger(uint256 v) external onlySteward {
        surgeTriggerTenths = v;
    }

    function allowProbe(address p) external onlySteward {
        if (p == address(0)) revert InvalidProbe();
        allowed[p] = true;
        emit ProbeAllowed(p);
    }

    function revokeProbe(address p) external onlySteward {
        allowed[p] = false;
        emit ProbeRevoked(p);
    }

    function ingest(uint256 turbidityTenths, uint256 temperatureHundredths) external {
        if (!allowed[msg.sender]) revert ProbeNotAllowed();
        readings[msg.sender] = Reading(turbidityTenths, temperatureHundredths, block.timestamp);
        emit TelemetryIngested(msg.sender, turbidityTenths, temperatureHundredths, block.timestamp);
    }

    function _fresh(address p) internal view returns (bool) {
        if (p == address(0)) return false;
        if (!allowed[p]) return false;
        Reading memory r = readings[p];
        if (r.timestamp == 0) return false;
        if (block.timestamp - r.timestamp > maxStaleSec) return false;
        return true;
    }

    function medianTurbidity() public view returns (uint256) {
        uint256[] memory vals = new uint256[](5);
        uint256 n = 0;
        for (uint256 i = 0; i < 5; i++) {
            if (_fresh(probes[i])) {
                vals[n] = readings[probes[i]].turbidityTenths;
                n++;
            }
        }
        if (n < 3) revert InsufficientFreshProbes();
        // sort first n
        for (uint256 i = 0; i < n; i++) {
            for (uint256 j = i + 1; j < n; j++) {
                if (vals[j] < vals[i]) {
                    uint256 t = vals[i];
                    vals[i] = vals[j];
                    vals[j] = t;
                }
            }
        }
        return vals[n / 2];
    }

    function medianTemperature() public view returns (uint256) {
        uint256[] memory vals = new uint256[](5);
        uint256 n = 0;
        for (uint256 i = 0; i < 5; i++) {
            if (_fresh(probes[i])) {
                vals[n] = readings[probes[i]].temperatureHundredths;
                n++;
            }
        }
        if (n < 3) revert InsufficientFreshProbes();
        for (uint256 i = 0; i < n; i++) {
            for (uint256 j = i + 1; j < n; j++) {
                if (vals[j] < vals[i]) {
                    uint256 t = vals[i];
                    vals[i] = vals[j];
                    vals[j] = t;
                }
            }
        }
        return vals[n / 2];
    }

    function publishSurge() external {
        uint256 m = medianTurbidity();
        if (m > surgeTriggerTenths) {
            emit FlashFloodSurge(m, surgeTriggerTenths);
        }
    }
}
