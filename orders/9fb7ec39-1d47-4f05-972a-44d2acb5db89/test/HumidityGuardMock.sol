// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/HumidityGuard.sol";

contract HumidityGuardMock is HumidityGuard {
    constructor(address _sensor, uint16 _maxStep, uint32 _confirmWindow, uint32 _maxAge)
        HumidityGuard(_sensor, _maxStep, _confirmWindow, _maxAge)
    {}

    function setSensor(address _sensor) external view returns (address) {
        return sensor;
    }
}