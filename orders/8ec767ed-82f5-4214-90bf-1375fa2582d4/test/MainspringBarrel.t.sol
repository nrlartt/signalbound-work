// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MainspringBarrel.sol";
import "../src/MainspringBarrelHandler.sol";

contract MainspringBarrelTest is Test {
    MainspringBarrel public barrel;
    MainspringBarrelHandler public handler;
    uint256 public constant CAP = 1000;
    uint256 public constant MIN = 10;

    function setUp() external {
        barrel = new MainspringBarrel(CAP, MIN);
        handler = new MainspringBarrelHandler(address(barrel));
    }

    function testFuzz_InvariantI1(uint256 turns) external {
        turns = bound(turns, 1, CAP);
        handler.wind(turns);
        handler.invariant_I1();
    }

    function testFuzz_InvariantI2(uint256 turns) external {
        turns = bound(turns, 1, CAP);
        handler.wind(turns);
        handler.invariant_I2();
    }

    function testFuzz_InvariantI3(uint256 wound, uint256 released) external {
        wound = bound(wound, 1, CAP);
        released = bound(released, 1, wound);
        handler.wind(wound);
        handler.release(released);
        handler.invariant_I3();
    }

    function testFuzz_InvariantI4(uint256 turns) external {
        turns = bound(turns, 1, CAP);
        handler.wind(turns);
        handler.release(turns);
        handler.invariant_I4();
    }

    function testFuzz_WindThenReleaseSame(uint256 turns) external {
        turns = bound(turns, 1, CAP);
        uint256 before = barrel.turnsStored();
        handler.wind(turns);
        handler.release(turns);
        assertEq(barrel.turnsStored(), before);
    }

    function testFuzz_WindZeroAlwaysReverts() external {
        vm.expectRevert(abi.encodeWithSelector(MainspringBarrel.ZeroTurns.selector));
        handler.wind(0);
    }
}
