// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/PneumaticSwitchRegistry.sol";

contract PneumaticSwitchRegistryTest is Test {
    PneumaticSwitchRegistry reg;
    address chief = address(0xC);
    address other = address(0xD);

    function setUp() public {
        vm.prank(chief);
        reg = new PneumaticSwitchRegistry(100);
    }

    function testValidLogging() public {
        vm.prank(chief);
        reg.logVaultPressure(1, 500, 400, 10);
        (uint16 inlet, uint16 outlet, uint16 caps, uint64 ts) = reg.latestVaultTelemetry(1);
        assertEq(inlet, 500);
        assertEq(outlet, 400);
        assertEq(caps, 10);
        assertEq(ts, block.timestamp);
        assertEq(reg.telemetryCount(1), 1);
    }

    function testJamAlertDetection() public {
        vm.prank(chief);
        reg.logVaultPressure(2, 500, 300, 5); // drop 200 > 100
        assertTrue(reg.hasJamAlert(2));
        vm.prank(chief);
        reg.logVaultPressure(2, 400, 350, 5); // drop 50 <= 100
        assertFalse(reg.hasJamAlert(2));
    }

    function testOutletGreaterThanInletRevert() public {
        vm.prank(chief);
        vm.expectRevert(PneumaticSwitchRegistry.InvalidPressure.selector);
        reg.logVaultPressure(3, 300, 400, 5);
    }

    function testOutOfRangeVaultIdAndLimitReverts() public {
        vm.prank(chief);
        vm.expectRevert(PneumaticSwitchRegistry.InvalidVaultId.selector);
        reg.logVaultPressure(0, 500, 400, 5);

        vm.prank(chief);
        vm.expectRevert(PneumaticSwitchRegistry.InvalidVaultId.selector);
        reg.logVaultPressure(21, 500, 400, 5);

        vm.prank(chief);
        vm.expectRevert(PneumaticSwitchRegistry.InvalidDropLimit.selector);
        reg.setJamDropLimit(10);
    }

    function testUnauthorizedCallerReverts() public {
        vm.prank(other);
        vm.expectRevert(PneumaticSwitchRegistry.NotChiefEngineer.selector);
        reg.logVaultPressure(1, 500, 400, 5);
    }

    function testLimitUpdates() public {
        vm.prank(chief);
        reg.setJamDropLimit(200);
        assertEq(reg.jamDropMbar(), 200);
        // now a 150 drop should not alert
        vm.prank(chief);
        reg.logVaultPressure(4, 500, 350, 5);
        assertFalse(reg.hasJamAlert(4));
    }

    function testConstructorInvalidLimitReverts() public {
        vm.prank(chief);
        vm.expectRevert(PneumaticSwitchRegistry.InvalidDropLimit.selector);
        new PneumaticSwitchRegistry(10);
    }
}
