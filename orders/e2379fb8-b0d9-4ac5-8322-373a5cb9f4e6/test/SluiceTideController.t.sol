// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/SluiceTideController.sol";

contract SluiceTideControllerTest is Test {
    SluiceTideController public controller;
    address public owner;
    address public operator;

    event SalinityMinimumSet(uint256 tenths);
    event StormSurgeAlert(bool active);
    event GateCycled(SluiceTideController.Gate indexed gate, bool open, uint256 timestamp);

    function setUp() public {
        owner = address(this);
        operator = makeAddr("operator");
        controller = new SluiceTideController(300);
    }

    function test_ConstructorSetsOwnerAndMinimum() public {
        assertEq(controller.owner(), owner);
        assertEq(controller.salinityMinimumTenths(), 300);
        assertFalse(controller.stormSurgeActive());
    }

    function test_ConstructorEmitsSalinityMinimumSet() public {
        vm.expectEmit(false, false, false, true);
        emit SalinityMinimumSet(250);
        SluiceTideController deployed = new SluiceTideController(250);
        assertEq(deployed.salinityMinimumTenths(), 250);
    }

    function test_SetSalinityMinimumUpdatesAndEmits() public {
        vm.expectEmit(false, false, false, true);
        emit SalinityMinimumSet(350);
        controller.setSalinityMinimum(350);
        assertEq(controller.salinityMinimumTenths(), 350);
    }

    function test_SetSalinityMinimumRevertsForNonOwner() public {
        vm.prank(operator);
        vm.expectRevert(SluiceTideController.NotOwner.selector);
        controller.setSalinityMinimum(350);
    }

    function test_SetStormSurgeActivatesAndEmits() public {
        vm.expectEmit(false, false, false, true);
        emit StormSurgeAlert(true);
        controller.setStormSurge(true);
        assertTrue(controller.stormSurgeActive());
    }

    function test_SetStormSurgeClears() public {
        controller.setStormSurge(true);
        controller.setStormSurge(false);
        assertFalse(controller.stormSurgeActive());
    }

    function test_SetStormSurgeRevertsForNonOwner() public {
        vm.prank(operator);
        vm.expectRevert(SluiceTideController.NotOwner.selector);
        controller.setStormSurge(true);
    }

    function test_CycleGateOpensWhenSalinitySufficient() public {
        vm.warp(1_700_000_000);
        vm.expectEmit(true, false, false, true);
        emit GateCycled(SluiceTideController.Gate.NorthChannel, true, 1_700_000_000);
        controller.cycleGate(SluiceTideController.Gate.NorthChannel, true, 320);

        assertTrue(controller.gateOpen(SluiceTideController.Gate.NorthChannel));
        assertEq(controller.lastCycleTime(SluiceTideController.Gate.NorthChannel), 1_700_000_000);
    }

    function test_CycleGateCloses() public {
        controller.cycleGate(SluiceTideController.Gate.MainLagoon, true, 300);
        assertTrue(controller.gateOpen(SluiceTideController.Gate.MainLagoon));

        controller.cycleGate(SluiceTideController.Gate.MainLagoon, false, 300);
        assertFalse(controller.gateOpen(SluiceTideController.Gate.MainLagoon));
    }

    function test_CycleGateAllowsExactMinimumSalinity() public {
        controller.cycleGate(SluiceTideController.Gate.SouthWeir, true, 300);
        assertTrue(controller.gateOpen(SluiceTideController.Gate.SouthWeir));
    }

    function test_CycleGateRevertsWhenSalinityTooLow() public {
        vm.expectRevert(
            abi.encodeWithSelector(SluiceTideController.SalinityTooLow.selector, 200, 300)
        );
        controller.cycleGate(SluiceTideController.Gate.NorthChannel, true, 200);
    }

    function test_CycleGateRevertsDuringStormSurge() public {
        controller.setStormSurge(true);
        vm.expectRevert(SluiceTideController.StormSurgeLocked.selector);
        controller.cycleGate(SluiceTideController.Gate.NorthChannel, true, 320);
    }

    function test_StormSurgeAutoLocksAllGates() public {
        controller.cycleGate(SluiceTideController.Gate.NorthChannel, true, 320);
        controller.cycleGate(SluiceTideController.Gate.MainLagoon, true, 320);
        controller.cycleGate(SluiceTideController.Gate.SouthWeir, true, 320);
        assertTrue(controller.gateOpen(SluiceTideController.Gate.NorthChannel));
        assertTrue(controller.gateOpen(SluiceTideController.Gate.MainLagoon));
        assertTrue(controller.gateOpen(SluiceTideController.Gate.SouthWeir));

        vm.warp(1_700_000_100);
        controller.setStormSurge(true);

        assertFalse(controller.gateOpen(SluiceTideController.Gate.NorthChannel));
        assertFalse(controller.gateOpen(SluiceTideController.Gate.MainLagoon));
        assertFalse(controller.gateOpen(SluiceTideController.Gate.SouthWeir));
        assertEq(controller.lastCycleTime(SluiceTideController.Gate.NorthChannel), 1_700_000_100);
        assertEq(controller.lastCycleTime(SluiceTideController.Gate.MainLagoon), 1_700_000_100);
        assertEq(controller.lastCycleTime(SluiceTideController.Gate.SouthWeir), 1_700_000_100);
    }

    function test_CycleWorksAfterStormCleared() public {
        controller.setStormSurge(true);
        controller.setStormSurge(false);

        controller.cycleGate(SluiceTideController.Gate.SouthWeir, true, 310);
        assertTrue(controller.gateOpen(SluiceTideController.Gate.SouthWeir));
    }

    function test_CoordinatesAllThreeGatesIndependently() public {
        controller.cycleGate(SluiceTideController.Gate.NorthChannel, true, 320);
        controller.cycleGate(SluiceTideController.Gate.MainLagoon, false, 320);
        controller.cycleGate(SluiceTideController.Gate.SouthWeir, true, 320);

        assertTrue(controller.gateOpen(SluiceTideController.Gate.NorthChannel));
        assertFalse(controller.gateOpen(SluiceTideController.Gate.MainLagoon));
        assertTrue(controller.gateOpen(SluiceTideController.Gate.SouthWeir));
    }

    function test_GetGateStatusReturnsState() public {
        vm.warp(1_700_000_200);
        controller.cycleGate(SluiceTideController.Gate.NorthChannel, true, 320);
        (bool isOpen, uint256 lastCycle) = controller.getGateStatus(SluiceTideController.Gate.NorthChannel);
        assertTrue(isOpen);
        assertEq(lastCycle, 1_700_000_200);
    }

    function test_SalinityMinimumUpdateAffectsFutureCycles() public {
        controller.setSalinityMinimum(400);
        vm.expectRevert(
            abi.encodeWithSelector(SluiceTideController.SalinityTooLow.selector, 350, 400)
        );
        controller.cycleGate(SluiceTideController.Gate.MainLagoon, true, 350);

        controller.cycleGate(SluiceTideController.Gate.MainLagoon, true, 400);
        assertTrue(controller.gateOpen(SluiceTideController.Gate.MainLagoon));
    }
}
