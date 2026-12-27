// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/WindTunnelRunLedger.sol";

contract WindTunnelRunLedgerTest is Test {
    WindTunnelRunLedger ledger;

    function setUp() public {
        ledger = new WindTunnelRunLedger();
    }

    function testValidRun() public {
        vm.expectEmit(true, true, false, true);
        emit WindTunnelRunLedger.RunRecorded(0, bytes8("MODEL001"), 100);
        ledger.recordRun(bytes8("MODEL001"), 100, 15, 1234);

        assertEq(ledger.runCount(), 1);
        WindTunnelRunLedger.Run memory run = ledger.getRun(0);
        assertEq(run.modelCode, bytes8("MODEL001"));
        assertEq(run.airspeedDmS, 100);
        assertEq(run.angleOfAttackX10, 15);
        assertEq(run.dragCoefficientX10000, 1234);
        assertEq(run.engineer, address(this));
    }

    function testBoundReverts() public {
        vm.expectRevert(WindTunnelRunLedger.ZeroModelCode.selector);
        ledger.recordRun(bytes8(0), 100, 15, 1234);

        vm.expectRevert(WindTunnelRunLedger.AirspeedOutOfRange.selector);
        ledger.recordRun(bytes8("MODEL001"), 9, 15, 1234);

        vm.expectRevert(WindTunnelRunLedger.AngleOutOfRange.selector);
        ledger.recordRun(bytes8("MODEL001"), 100, 301, 1234);

        vm.expectRevert(WindTunnelRunLedger.DragOutOfRange.selector);
        ledger.recordRun(bytes8("MODEL001"), 100, 15, 0);
    }

    function testPerModelCounter() public {
        ledger.recordRun(bytes8("MODEL001"), 100, 15, 1234);
        ledger.recordRun(bytes8("MODEL002"), 200, -10, 5000);
        ledger.recordRun(bytes8("MODEL001"), 300, 0, 9000);

        uint256[] memory modelOne = ledger.runsForModel(bytes8("MODEL001"));
        uint256[] memory modelTwo = ledger.runsForModel(bytes8("MODEL002"));
        assertEq(modelOne.length, 2);
        assertEq(modelTwo.length, 1);
        assertEq(modelOne[0], 0);
        assertEq(modelOne[1], 2);
    }

    function testEvent() public {
        ledger.recordRun(bytes8("MODEL001"), 100, 15, 1234);
        vm.expectEmit(true, true, false, true);
        emit WindTunnelRunLedger.RunRecorded(1, bytes8("MODEL002"), 200);
        ledger.recordRun(bytes8("MODEL002"), 200, -10, 5000);
    }
}
