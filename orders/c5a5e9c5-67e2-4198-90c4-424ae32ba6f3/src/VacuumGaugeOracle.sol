// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract VacuumGaugeOracle {
    error ZeroGauge();
    error DuplicateGauge();
    error InvalidMaxAge();
    error NotGauge();
    error PressureOutOfRange();
    error QuorumNotMet();

    uint64 public immutable maxAgeSec;
    address[5] public gauges;
    mapping(address => uint16) public readings;
    mapping(address => uint64) public readingTs;

    event GaugeUpdated(address indexed gauge, uint16 mbar, uint64 ts);

    constructor(address[5] memory _gauges, uint64 _maxAgeSec) {
        if (_maxAgeSec < 30 || _maxAgeSec > 3600) revert InvalidMaxAge();
        for (uint256 i = 0; i < 5; i++) {
            if (_gauges[i] == address(0)) revert ZeroGauge();
            for (uint256 j = i + 1; j < 5; j++) {
                if (_gauges[i] == _gauges[j]) revert DuplicateGauge();
            }
        }
        gauges = _gauges;
        maxAgeSec = _maxAgeSec;
    }

    function isGauge(address a) public view returns (bool) {
        for (uint256 i = 0; i < 5; i++) if (gauges[i] == a) return true;
        return false;
    }

    function submitPressure(uint16 mbar) external {
        if (!isGauge(msg.sender)) revert NotGauge();
        if (mbar < 200 || mbar > 1100) revert PressureOutOfRange();
        readings[msg.sender] = mbar;
        readingTs[msg.sender] = uint64(block.timestamp);
        emit GaugeUpdated(msg.sender, mbar, uint64(block.timestamp));
    }

    function quorumMedianMbar() external view returns (uint16 medianMbar, uint8 liveCount, uint64 oldestFreshTs) {
        uint16[5] memory vals;
        uint64[5] memory tss;
        uint8 n = 0;
        for (uint256 i = 0; i < 5; i++) {
            address g = gauges[i];
            uint64 ts = readingTs[g];
            if (ts == 0) continue;
            if (block.timestamp - ts <= maxAgeSec) {
                vals[n] = readings[g];
                tss[n] = ts;
                n++;
            }
        }
        if (n < 4) revert QuorumNotMet();
        for (uint256 i = 1; i < n; i++) {
            uint16 key = vals[i];
            uint64 kt = tss[i];
            uint256 j = i;
            while (j > 0 && vals[j-1] > key) {
                vals[j] = vals[j-1];
                tss[j] = tss[j-1];
                j--;
            }
            vals[j] = key;
            tss[j] = kt;
        }
        if (n == 5) {
            medianMbar = vals[2];
        } else {
            medianMbar = uint16((uint256(vals[1]) + uint256(vals[2])) / 2);
        }
        liveCount = n;
        oldestFreshTs = tss[0];
        for (uint256 i = 1; i < n; i++) {
            if (tss[i] < oldestFreshTs) oldestFreshTs = tss[i];
        }
    }
}
