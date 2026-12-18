// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract VatPhOracle {
    error BadBounds();
    error NotSensor();
    error BadPh();
    error StaleVat(uint8 fresh);
    error OutOfRange(uint16 medianPh);

    address[3] public sensors;
    uint32 public maxAge;
    uint16 public minPh;
    uint16 public maxPh;

    struct Reading {
        uint16 phX100;
        uint32 timestamp;
    }

    mapping(address => Reading) public latest;

    constructor(address[3] memory _sensors, uint32 _maxAge, uint16 _minPh, uint16 _maxPh) {
        if (_minPh >= _maxPh || _maxPh > 1400) {
            revert BadBounds();
        }
        sensors[0] = _sensors[0];
        sensors[1] = _sensors[1];
        sensors[2] = _sensors[2];
        maxAge = _maxAge;
        minPh = _minPh;
        maxPh = _maxPh;
    }

    function isSensor(address _sensor) public view returns (bool) {
        return _sensor == sensors[0] || _sensor == sensors[1] || _sensor == sensors[2];
    }

    function submit(uint16 phX100) public {
        if (!isSensor(msg.sender)) {
            revert NotSensor();
        }
        if (phX100 > 1400) {
            revert BadPh();
        }
        latest[msg.sender] = Reading({phX100: phX100, timestamp: uint32(block.timestamp)});
    }

    function vatState() public view returns (uint8 fresh, uint16 medianPh, bool ready) {
        uint32 now = uint32(block.timestamp);
        uint8 count = 0;
        uint16[3] memory vals;
        uint8 idx = 0;

        for (uint8 i = 0; i < 3; i++) {
            Reading storage r = latest[sensors[i]];
            if (r.timestamp != 0 && now - r.timestamp <= maxAge) {
                vals[idx] = r.phX100;
                idx++;
                count++;
            }
        }

        fresh = count;

        if (count < 2) {
            medianPh = 0;
            ready = false;
            return (fresh, medianPh, ready);
        }

        if (count == 2) {
            medianPh = (vals[0] + vals[1]) / 2;
        } else {
            if (vals[0] > vals[1]) {
                (vals[0], vals[1]) = (vals[1], vals[0]);
            }
            if (vals[1] > vals[2]) {
                (vals[1], vals[2]) = (vals[2], vals[1]);
            }
            if (vals[0] > vals[1]) {
                (vals[0], vals[1]) = (vals[1], vals[0]);
            }
            medianPh = vals[1];
        }

        ready = medianPh >= minPh && medianPh <= maxPh;
        return (fresh, medianPh, ready);
    }

    function requireReady() public view {
        (uint8 fresh, uint16 medianPh, bool ready) = vatState();
        if (fresh < 2) {
            revert StaleVat(fresh);
        }
        if (!ready) {
            revert OutOfRange(medianPh);
        }
    }
}
