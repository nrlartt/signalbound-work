// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/StormSurgeGateLog.sol";

contract StormSurgeGateLogTest is Test {
    StormSurgeGateLog internal gateLog;

    function setUp() public {
        gateLog = new StormSurgeGateLog();
    }

    function testNormalClosure() public {
        vm.warp(1_700_000_000);
        gateLog.logClosure(1, 100, 50);

        assertEq(gateLog.closureCount(), 1);

        StormSurgeGateLog.Closure memory c = gateLog.getClosure(0);
        assertEq(c.sectorId, 1);
        assertEq(c.waterLevelCmNap, 100);
        assertEq(c.windKnots, 50);
        assertEq(c.recorder, address(this));
        assertEq(c.closedAt, uint64(1_700_000_000));
        assertEq(gateLog.barrierChief(), address(this));
    }

    function testClosureLoggedEvent() public {
        vm.expectEmit(true, true, false, true);
        emit StormSurgeGateLog.ClosureLogged(0, 2, -50);

        gateLog.logClosure(2, -50, 80);
    }

    function testRejectInvalidSectorId() public {
        vm.expectRevert(StormSurgeGateLog.InvalidSectorId.selector);
        gateLog.logClosure(0, 100, 50);

        vm.expectRevert(StormSurgeGateLog.InvalidSectorId.selector);
        gateLog.logClosure(3, 100, 50);
    }

    function testRejectInvalidWaterLevel() public {
        vm.expectRevert(StormSurgeGateLog.InvalidWaterLevel.selector);
        gateLog.logClosure(1, -201, 50);

        vm.expectRevert(StormSurgeGateLog.InvalidWaterLevel.selector);
        gateLog.logClosure(1, 501, 50);
    }

    function testRejectInvalidWind() public {
        vm.expectRevert(StormSurgeGateLog.InvalidWind.selector);
        gateLog.logClosure(1, 100, 121);
    }

    function testMultipleClosuresAppend() public {
        gateLog.logClosure(1, -200, 0);
        gateLog.logClosure(2, 500, 120);

        assertEq(gateLog.closureCount(), 2);

        StormSurgeGateLog.Closure memory first = gateLog.getClosure(0);
        StormSurgeGateLog.Closure memory second = gateLog.getClosure(1);
        assertEq(first.sectorId, 1);
        assertEq(first.waterLevelCmNap, -200);
        assertEq(first.windKnots, 0);
        assertEq(second.sectorId, 2);
        assertEq(second.waterLevelCmNap, 500);
        assertEq(second.windKnots, 120);
    }
}
