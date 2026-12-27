// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/SiphonFloodGate.sol";

contract SiphonFloodGateTest is Test {
    SiphonFloodGate gate;
    address[3] ops;

    function setUp() public {
        ops = [makeAddr("lower"), makeAddr("river"), makeAddr("siphon")];
        gate = new SiphonFloodGate(ops);
    }

    function testTripOnStageThreshold() public {
        vm.prank(ops[0]);
        gate.reportConditions(0, 1001, 10);
        assertTrue(gate.floodLocked(0));
    }

    function testTripOnTurbidityCeiling() public {
        vm.prank(ops[1]);
        gate.reportConditions(1, 100, 51);
        assertTrue(gate.floodLocked(1));
    }

    function testNoTripBelowThresholds() public {
        vm.prank(ops[2]);
        gate.reportConditions(2, 999, 49);
        assertFalse(gate.floodLocked(2));
    }

    function testOnlyOperatorCanReport() public {
        vm.expectRevert(abi.encodeWithSelector(SiphonFloodGate.NotOperator.selector, address(this)));
        gate.reportConditions(0, 1001, 10);
    }

    function testClearLock() public {
        vm.prank(ops[0]);
        gate.reportConditions(0, 1001, 10);
        vm.prank(ops[0]);
        gate.clearFloodLock(0);
        assertFalse(gate.floodLocked(0));
    }
}
