// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/SunshineRecordLedger.sol";

contract SunshineRecordLedgerTest is Test {
    SunshineRecordLedger ledger;
    address coord = address(0xC0);
    address obs = address(0x0B);

    function setUp() public {
        vm.prank(coord);
        ledger = new SunshineRecordLedger();
        // coord is deployer/networkCoordinator by default; re-deploy as coord not needed since test contract is deployer.
    }

    function _deployAsCoord() internal {
        // ensure coord is coordinator: redeploy with coord as deployer
    }

    function testBasic() public {
        // deployer is coordinator
        ledger = new SunshineRecordLedger();
        ledger.addObserver(obs);
        vm.prank(obs);
        ledger.submitReading(1, 10, 50, 3);
        assertEq(ledger.readingCount(1), 1);
        SunshineRecordLedger.Reading memory r = ledger.getReading(1, 0);
        assertEq(r.sunshineTenths, 50);
        SunshineRecordLedger.Reading memory lr = ledger.latestReading(1);
        assertEq(lr.day, 10);
        assertEq(ledger.totalSunshine(1), 50);
    }

    function testDuplicateDay() public {
        ledger = new SunshineRecordLedger();
        ledger.addObserver(obs);
        vm.prank(obs);
        ledger.submitReading(1, 10, 50, 3);
        vm.prank(obs);
        vm.expectRevert(SunshineRecordLedger.DuplicateDay.selector);
        ledger.submitReading(1, 10, 60, 2);
    }

    function testOrdering() public {
        ledger = new SunshineRecordLedger();
        ledger.addObserver(obs);
        vm.prank(obs);
        ledger.submitReading(1, 10, 50, 3);
        vm.prank(obs);
        vm.expectRevert(SunshineRecordLedger.DayNotIncreasing.selector);
        ledger.submitReading(1, 5, 60, 2);
    }

    function testPermissions() public {
        ledger = new SunshineRecordLedger();
        vm.expectRevert(SunshineRecordLedger.NotObserver.selector);
        vm.prank(obs);
        ledger.submitReading(1, 10, 50, 3);
        vm.prank(obs);
        vm.expectRevert(SunshineRecordLedger.NotCoordinator.selector);
        ledger.addObserver(address(0x1));
    }

    function testFlagging() public {
        ledger = new SunshineRecordLedger();
        ledger.addObserver(obs);
        vm.prank(obs);
        ledger.submitReading(1, 10, 50, 3);
        ledger.flagReading(1, 10, true);
        assertEq(ledger.totalSunshine(1), 0);
        SunshineRecordLedger.Reading memory r = ledger.getReading(1, 0);
        assertTrue(r.flagged);
        ledger.flagReading(1, 10, false);
        assertEq(ledger.totalSunshine(1), 50);
    }

    function testTotals() public {
        ledger = new SunshineRecordLedger();
        ledger.addObserver(obs);
        vm.prank(obs);
        ledger.submitReading(1, 10, 50, 3);
        vm.prank(obs);
        ledger.submitReading(1, 11, 30, 2);
        assertEq(ledger.totalSunshine(1), 80);
        ledger.flagReading(1, 10, true);
        assertEq(ledger.totalSunshine(1), 30);
    }
}
