// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/ReceiverFluxRegistry.sol";

contract ReceiverFluxRegistryTest is Test {
    ReceiverFluxRegistry internal reg;
    address internal sup;
    address internal other;

    function setUp() public {
        sup = makeAddr("sup");
        other = makeAddr("other");
        vm.prank(sup);
        reg = new ReceiverFluxRegistry(800);
    }

    function testValidPanelLog() public {
        vm.prank(sup);
        reg.submitPanelFlux(1, 500, 300, 10);

        ReceiverFluxRegistry.PanelReading memory r = reg.getPanelReading(1);
        assertEq(r.fluxKwM2, 500);
        assertEq(r.tubeTempC, 300);
        assertEq(r.windKmh, 10);
        assertEq(reg.readingTotal(1), 1);
        assertTrue(r.timestamp > 0);
        assertFalse(reg.requiresDefocus(1));
    }

    function testDefocusAlertTriggering() public {
        vm.prank(sup);
        vm.expectEmit(true, false, false, true);
        emit ReceiverFluxRegistry.PanelFluxLogged(2, 900, 310, true);
        reg.submitPanelFlux(2, 900, 310, 12);

        assertTrue(reg.requiresDefocus(2));
        ReceiverFluxRegistry.PanelReading memory r = reg.getPanelReading(2);
        assertEq(r.fluxKwM2, 900);
        assertEq(r.tubeTempC, 310);
        assertEq(r.windKmh, 12);
    }

    function testNoDefocusWhenAtLimit() public {
        vm.prank(sup);
        vm.expectEmit(true, false, false, true);
        emit ReceiverFluxRegistry.PanelFluxLogged(3, 800, 300, false);
        reg.submitPanelFlux(3, 800, 300, 10);

        assertFalse(reg.requiresDefocus(3));
    }

    function testInvalidPanelIdReverts() public {
        vm.prank(sup);
        vm.expectRevert(ReceiverFluxRegistry.InvalidPanelId.selector);
        reg.submitPanelFlux(0, 100, 200, 5);

        vm.prank(sup);
        vm.expectRevert(ReceiverFluxRegistry.InvalidPanelId.selector);
        reg.submitPanelFlux(17, 100, 200, 5);
    }

    function testFluxTooHighReverts() public {
        vm.prank(sup);
        vm.expectRevert(ReceiverFluxRegistry.FluxTooHigh.selector);
        reg.submitPanelFlux(1, 2001, 200, 5);
    }

    function testUnauthorizedCallerReverts() public {
        vm.prank(other);
        vm.expectRevert(ReceiverFluxRegistry.Unauthorized.selector);
        reg.submitPanelFlux(1, 100, 200, 5);

        vm.prank(other);
        vm.expectRevert(ReceiverFluxRegistry.Unauthorized.selector);
        reg.setFluxLimit(900);
    }

    function testInvalidLimitConstructorReverts() public {
        vm.expectRevert(ReceiverFluxRegistry.InvalidFluxLimit.selector);
        new ReceiverFluxRegistry(599);

        vm.expectRevert(ReceiverFluxRegistry.InvalidFluxLimit.selector);
        new ReceiverFluxRegistry(1201);
    }

    function testSetFluxLimitUpdatesAndValidates() public {
        vm.prank(sup);
        reg.submitPanelFlux(4, 900, 320, 8);
        assertTrue(reg.requiresDefocus(4));

        vm.prank(sup);
        reg.setFluxLimit(1000);
        assertEq(reg.peakFluxLimitKwM2(), 1000);
        assertFalse(reg.requiresDefocus(4));

        vm.prank(sup);
        vm.expectRevert(ReceiverFluxRegistry.InvalidFluxLimit.selector);
        reg.setFluxLimit(500);
    }
}
