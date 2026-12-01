// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract LockBasin {
    uint32 public capacityCm;
    uint16 public minDraftCm;
    uint32 public depthCm;

    constructor(uint32 _capacityCm, uint16 _minDraftCm) {
        capacityCm = _capacityCm;
        minDraftCm = _minDraftCm;
        depthCm = 0;
    }

    function fill(uint32 cm) external {
        require(cm > 0, "ZeroLevel");
        require(depthCm + cm <= capacityCm, "Overfill");
        depthCm += cm;
    }

    function drain(uint32 cm) external {
        require(depthCm >= cm, "Underflow");
        depthCm -= cm;
    }

    function navigable() external view returns (bool) {
        return depthCm >= minDraftCm;
    }
}
