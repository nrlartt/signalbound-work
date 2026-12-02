// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./MainspringBarrel.sol";

contract MainspringBarrelHandler {
    MainspringBarrel public barrel;
    uint256 public totalWound;
    uint256 public totalReleased;

    constructor(address barrelAddr) {
        barrel = MainspringBarrel(barrelAddr);
    }

    function wind(uint256 turns) external {
        if (turns == 0) revert ZeroTurns();
        if (barrel.turnsStored() + turns > barrel.capacityTurns()) revert Overwind();
        barrel.wind(turns);
        totalWound = totalWound + turns;
    }

    function release(uint256 turns) external {
        if (turns > barrel.turnsStored()) revert Underflow();
        barrel.release(turns);
        totalReleased = totalReleased + turns;
    }

    function invariant_I1() external view {
        assert(barrel.turnsStored() <= barrel.capacityTurns());
    }

    function invariant_I2() external view {
        assert(barrel.tight() == (barrel.turnsStored() >= barrel.minTurns()));
    }

    function invariant_I3() external view {
        assert(barrel.turnsStored() == totalWound - totalReleased);
    }

    function invariant_I4() external view {
        assert(barrel.turnsStored() == 0 || barrel.turnsStored() < barrel.capacityTurns());
    }

    error ZeroTurns();
    error Overwind();
    error Underflow();
}
