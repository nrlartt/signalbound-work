// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/WellheadPressureLedger.sol";

contract WellheadPressureLedgerTest is Test {
    WellheadPressureLedger ledger;
    address engineer;
    address other;

    function setUp() public {
        engineer = makeAddr("engineer");
        other = makeAddr("other");
        vm.prank(engineer);
        ledger = new WellheadPressureLedger(200);
    }

    function testNormalRecording() public {
        vm.prank(engineer);
        ledger.logPressure(1, 150, 120, 5);
        WellheadPressureLedger.PressureSample memory s = ledger.latestSample(1);
        assertEq(s.pressureBarX10, 150);
        assertEq(s.tempC, 120);
        assertEq(s.flowKgS, 5);
        assertEq(ledger.sampleCount(1), 1);
    }

    function testReliefFlagged() public {
        vm.prank(engineer);
        ledger.logPressure(2, 250, 130, 6);
        assertTrue(ledger.needsRelief(2));
    }

    function testInvalidWellIdReverts() public {
        vm.prank(engineer);
        vm.expectRevert(WellheadPressureLedger.InvalidWellId.selector);
        ledger.logPressure(0, 150, 120, 5);
    }

    function testInvalidPressureReverts() public {
        vm.prank(engineer);
        vm.expectRevert(WellheadPressureLedger.InvalidPressure.selector);
        ledger.logPressure(1, 5, 120, 5);
    }

    function testUnauthorizedReverts() public {
        vm.prank(other);
        vm.expectRevert(WellheadPressureLedger.Unauthorized.selector);
        ledger.logPressure(1, 150, 120, 5);
    }

    function testLimitUpdate() public {
        vm.prank(engineer);
        ledger.updateOverpressureLimit(300);
        assertEq(ledger.overpressureBarX10(), 300);
        vm.prank(engineer);
        vm.expectRevert(WellheadPressureLedger.InvalidLimit.selector);
        ledger.updateOverpressureLimit(100);
    }

    function testConstructorInvalidLimit() public {
        vm.prank(engineer);
        vm.expectRevert(WellheadPressureLedger.InvalidLimit.selector);
        new WellheadPressureLedger(100);
    }
}
