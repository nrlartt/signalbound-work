// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract SpinSpeed {
    address public immutable primary;
    address public immutable backup;
    uint32 public immutable maxAge;
    uint16 public immutable tolerance;

    struct Reading {
        uint16 centiRpm;
        uint32 timestamp;
    }

    mapping(address => Reading) public readings;

    error NotTacho(address caller);
    error OutOfRange(uint16 centiRpm);
    error BothStale(uint256 primaryAt, uint256 backupAt);

    constructor(address _primary, address _backup, uint32 _maxAge, uint16 _tolerance) {
        require(_primary != address(0), "primary cannot be zero");
        require(_backup != address(0), "backup cannot be zero");
        require(_primary != _backup, "primary and backup must differ");
        primary = _primary;
        backup = _backup;
        maxAge = _maxAge;
        tolerance = _tolerance;
    }

    function report(uint16 centiRpm) external {
        if (msg.sender != primary && msg.sender != backup) {
            revert NotTacho(msg.sender);
        }
        if (centiRpm > 1200) {
            revert OutOfRange(centiRpm);
        }
        readings[msg.sender] = Reading({centiRpm: centiRpm, timestamp: uint32(block.timestamp)});
    }

    function speed() external view returns (uint16 centiRpm, bool fromBackup, bool disputed) {
        uint32 now = uint32(block.timestamp);
        Reading storage primaryReading = readings[primary];
        Reading storage backupReading = readings[backup];

        bool primaryFresh = primaryReading.timestamp != 0 && now - primaryReading.timestamp <= maxAge;
        bool backupFresh = backupReading.timestamp != 0 && now - backupReading.timestamp <= maxAge;

        if (primaryFresh) {
            centiRpm = primaryReading.centiRpm;
            fromBackup = false;
        } else if (backupFresh) {
            centiRpm = backupReading.centiRpm;
            fromBackup = true;
        } else {
            revert BothStale(uint256(primaryReading.timestamp), uint256(backupReading.timestamp));
        }

        if (primaryFresh && backupFresh) {
            uint16 diff = primaryReading.centiRpm > backupReading.centiRpm
                ? primaryReading.centiRpm - backupReading.centiRpm
                : backupReading.centiRpm - primaryReading.centiRpm;
            disputed = diff > tolerance;
        }
    }

    function safeToBoard() external view returns (bool) {
        uint32 now = uint32(block.timestamp);
        Reading storage primaryReading = readings[primary];
        Reading storage backupReading = readings[backup];

        bool primaryFresh = primaryReading.timestamp != 0 && now - primaryReading.timestamp <= maxAge;
        bool backupFresh = backupReading.timestamp != 0 && now - backupReading.timestamp <= maxAge;

        uint16 chosen;
        if (primaryFresh) {
            chosen = primaryReading.centiRpm;
        } else if (backupFresh) {
            chosen = backupReading.centiRpm;
        } else {
            revert BothStale(uint256(primaryReading.timestamp), uint256(backupReading.timestamp));
        }

        return chosen <= 50;
    }

    function sourceOf(address src) external view returns (uint16 centiRpm, uint32 timestamp) {
        Reading storage r = readings[src];
        return (r.centiRpm, r.timestamp);
    }
}