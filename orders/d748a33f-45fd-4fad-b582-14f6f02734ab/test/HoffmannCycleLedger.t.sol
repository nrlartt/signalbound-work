// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/HoffmannCycleLedger.sol";

contract HoffmannCycleLedgerTest is Test {
    HoffmannCycleLedger ledger;
    address master;
    address burner;
    address stranger;

    function setUp() public {
        master = address(this);
        burner = makeAddr("burner");
        stranger = makeAddr("stranger");
        ledger = new HoffmannCycleLedger();
        ledger.appointBurner(burner);
    }

    function testCompleteCycle() public {
        ledger.loadChamber(0, 1000);
        ledger.startFiring(0, 1000);
        ledger.startCooling(0);
        ledger.unloadChamber(0, 900);
        (HoffmannCycleLedger.Stage stage, , , ) = ledger.chambers(0);
        assertEq(uint256(stage), uint256(HoffmannCycleLedger.Stage.Empty));
        assertEq(ledger.totalLoaded(), 1000);
        assertEq(ledger.totalUsable(), 900);
    }

    function testIllegalTransition() public {
        vm.expectRevert(HoffmannCycleLedger.InvalidTransition.selector);
        ledger.startFiring(0, 1000);
    }

    function testFiringLimit() public {
        for (uint256 i = 0; i < 4; i++) {
            ledger.loadChamber(i, 500);
            ledger.startFiring(i, 900);
        }
        ledger.loadChamber(4, 500);
        vm.expectRevert(HoffmannCycleLedger.TooManyFirings.selector);
        ledger.startFiring(4, 900);
    }

    function testBrickValidation() public {
        vm.expectRevert(HoffmannCycleLedger.InvalidBrickCount.selector);
        ledger.loadChamber(0, 100);
        vm.expectRevert(HoffmannCycleLedger.InvalidBrickCount.selector);
        ledger.loadChamber(0, 6000);
    }

    function testUsableExceedsLoaded() public {
        ledger.loadChamber(0, 1000);
        ledger.startFiring(0, 1000);
        ledger.startCooling(0);
        vm.expectRevert(HoffmannCycleLedger.UsableExceedsLoaded.selector);
        ledger.unloadChamber(0, 1001);
    }

    function testAccessControl() public {
        vm.prank(stranger);
        vm.expectRevert(HoffmannCycleLedger.NotAuthorized.selector);
        ledger.loadChamber(0, 1000);
    }

    function testBurnerCanAct() public {
        vm.prank(burner);
        ledger.loadChamber(1, 600);
        (HoffmannCycleLedger.Stage s, , , ) = ledger.chambers(1);
        assertEq(uint256(s), uint256(HoffmannCycleLedger.Stage.Loaded));
    }
}
