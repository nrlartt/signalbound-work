// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract MainspringBarrel {
    uint256 public capacityTurns;
    uint256 public minTurns;
    uint256 public turnsStored;

    constructor(uint256 _capacityTurns, uint256 _minTurns) {
        capacityTurns = _capacityTurns;
        minTurns = _minTurns;
    }

    function wind(uint256 turns) external {
        if (turns == 0) revert ZeroTurns();
        if (turnsStored + turns > capacityTurns) revert Overwind();
        turnsStored = turnsStored + turns;
    }

    function release(uint256 turns) external {
        if (turns > turnsStored) revert Underflow();
        turnsStored = turnsStored - turns;
    }

    function tight() external view returns (bool) {
        return turnsStored >= minTurns;
    }

    error ZeroTurns();
    error Overwind();
    error Underflow();
}
