// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/FloatProfileRegistry.sol";

contract FloatProfileRegistryTest is Test {
    FloatProfileRegistry reg;
    address coord;
    address op;

    function setUp() public {
        coord = makeAddr("coord");
        op = makeAddr("op");
        vm.prank(coord);
        reg = new FloatProfileRegistry();
        vm.prank(coord);
        reg.authorizeOperator(op);
    }

    function _submit(uint32 fid, uint16 cycle) internal {
        vm.prank(op);
        reg.submitProfile(fid, cycle, 1000, 100, 3500);
    }

    function testSubmitSuccess() public {
        _submit(1, 1);
        assertEq(reg.profileCount(), 1);
        FloatProfileRegistry.Profile memory p = reg.getProfile(0);
        assertEq(p.floatId, 1);
        assertEq(p.cycle, 1);
        assertEq(p.pressure, 1000);
        assertEq(p.temperature, 100);
        assertEq(p.salinity, 3500);
        assertEq(p.submitter, op);
    }

    function testZeroFloatId() public {
        vm.prank(op);
        vm.expectRevert(FloatProfileRegistry.ZeroFloatId.selector);
        reg.submitProfile(0, 1, 1000, 100, 3500);
    }

    function testPressureTooHigh() public {
        vm.prank(op);
        vm.expectRevert(FloatProfileRegistry.PressureTooHigh.selector);
        reg.submitProfile(1, 1, 6001, 100, 3500);
    }

    function testTempLow() public {
        vm.prank(op);
        vm.expectRevert(FloatProfileRegistry.TemperatureOutOfRange.selector);
        reg.submitProfile(1, 1, 1000, -251, 3500);
    }

    function testTempHigh() public {
        vm.prank(op);
        vm.expectRevert(FloatProfileRegistry.TemperatureOutOfRange.selector);
        reg.submitProfile(1, 1, 1000, 4001, 3500);
    }

    function testSalinityHigh() public {
        vm.prank(op);
        vm.expectRevert(FloatProfileRegistry.SalinityOutOfRange.selector);
        reg.submitProfile(1, 1, 1000, 100, 4201);
    }

    function testCycleNotIncreasing() public {
        _submit(1, 5);
        vm.prank(op);
        vm.expectRevert(FloatProfileRegistry.CycleNotIncreasing.selector);
        reg.submitProfile(1, 5, 1000, 100, 3500);
        vm.prank(op);
        vm.expectRevert(FloatProfileRegistry.CycleNotIncreasing.selector);
        reg.submitProfile(1, 3, 1000, 100, 3500);
    }

    function testPermissions() public {
        address other = makeAddr("other");
        vm.prank(other);
        vm.expectRevert(FloatProfileRegistry.NotOperator.selector);
        reg.submitProfile(1, 1, 1000, 100, 3500);
        vm.prank(other);
        vm.expectRevert(FloatProfileRegistry.NotCoordinator.selector);
        reg.authorizeOperator(other);
    }

    function testLatestProfile() public {
        _submit(1, 1);
        _submit(1, 2);
        _submit(2, 1);
        assertEq(reg.profileCountByFloat(1), 2);
        assertEq(reg.profileCountByFloat(2), 1);
        FloatProfileRegistry.Profile memory p1 = reg.latestProfile(1);
        assertEq(p1.cycle, 2);
        FloatProfileRegistry.Profile memory p2 = reg.latestProfile(2);
        assertEq(p2.cycle, 1);
    }

    function testOperatorRevoke() public {
        vm.prank(coord);
        reg.revokeOperator(op);
        vm.prank(op);
        vm.expectRevert(FloatProfileRegistry.NotOperator.selector);
        reg.submitProfile(1, 1, 1000, 100, 3500);
    }
}