// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/OasisCisternGate.sol";

contract OasisCisternGateTest is Test {
    OasisCisternGate gate;

    function setUp() public {
        gate = new OasisCisternGate(100);
        gate.setQuota(OasisCisternGate.Band.Ridge, 50);
        gate.setQuota(OasisCisternGate.Band.MidTerrace, 40);
        gate.setQuota(OasisCisternGate.Band.ValleyGrove, 30);
        gate.setEpochCap(OasisCisternGate.Band.Ridge, 100);
        gate.setEpochCap(OasisCisternGate.Band.MidTerrace, 80);
        gate.setEpochCap(OasisCisternGate.Band.ValleyGrove, 60);
    }

    function testDepositAndDrawdown() public {
        gate.depositReserve(300);
        gate.drawdown(OasisCisternGate.Band.Ridge, 40, address(0x1234));
        assertEq(gate.reserveLiters(), 260);
        assertEq(gate.epochUsageLiters(OasisCisternGate.Band.Ridge, 0), 40);
    }

    function testQuotaExceeded() public {
        gate.depositReserve(300);
        vm.expectRevert(OasisCisternGate.QuotaExceeded.selector);
        gate.drawdown(OasisCisternGate.Band.Ridge, 51, address(0x1234));
    }

    function testEpochCapExceeded() public {
        gate.depositReserve(300);
        gate.drawdown(OasisCisternGate.Band.Ridge, 50, address(0x1234));
        gate.drawdown(OasisCisternGate.Band.Ridge, 50, address(0x1234));
        vm.expectRevert(OasisCisternGate.EpochCapExceeded.selector);
        gate.drawdown(OasisCisternGate.Band.Ridge, 1, address(0x1234));
    }

    function testDroughtLocked() public {
        gate.depositReserve(300);
        gate.setDroughtLock(true);
        vm.expectRevert(OasisCisternGate.DroughtLocked.selector);
        gate.drawdown(OasisCisternGate.Band.Ridge, 10, address(0x1234));
    }

    function testBelowMinimumBufferActivatesLock() public {
        gate.depositReserve(140);
        gate.drawdown(OasisCisternGate.Band.Ridge, 50, address(0x1234));
        assertTrue(gate.droughtLocked());
        assertEq(gate.reserveLiters(), 90);
    }

    function testAdvanceEpochResetsUsage() public {
        gate.depositReserve(300);
        gate.drawdown(OasisCisternGate.Band.Ridge, 40, address(0x1234));
        gate.advanceEpoch();
        assertEq(gate.epoch(), 1);
        assertEq(gate.epochUsageLiters(OasisCisternGate.Band.Ridge, 1), 0);
        gate.drawdown(OasisCisternGate.Band.Ridge, 40, address(0x1234));
        assertEq(gate.epochUsageLiters(OasisCisternGate.Band.Ridge, 1), 40);
    }

    function testMidTerraceDrawdown() public {
        gate.depositReserve(300);
        gate.drawdown(OasisCisternGate.Band.MidTerrace, 30, address(0x5678));
        assertEq(gate.reserveLiters(), 270);
        assertEq(gate.epochUsageLiters(OasisCisternGate.Band.MidTerrace, 0), 30);
    }

    function testMidTerraceQuotaExceeded() public {
        gate.depositReserve(300);
        vm.expectRevert(OasisCisternGate.QuotaExceeded.selector);
        gate.drawdown(OasisCisternGate.Band.MidTerrace, 41, address(0x5678));
    }

    function testMidTerraceEpochCapExceeded() public {
        gate.depositReserve(300);
        gate.drawdown(OasisCisternGate.Band.MidTerrace, 40, address(0x5678));
        gate.drawdown(OasisCisternGate.Band.MidTerrace, 40, address(0x5678));
        vm.expectRevert(OasisCisternGate.EpochCapExceeded.selector);
        gate.drawdown(OasisCisternGate.Band.MidTerrace, 1, address(0x5678));
    }

    function testValleyGroveDrawdown() public {
        gate.depositReserve(300);
        gate.drawdown(OasisCisternGate.Band.ValleyGrove, 20, address(0x9abc));
        assertEq(gate.reserveLiters(), 280);
        assertEq(gate.epochUsageLiters(OasisCisternGate.Band.ValleyGrove, 0), 20);
    }

    function testValleyGroveQuotaExceeded() public {
        gate.depositReserve(300);
        vm.expectRevert(OasisCisternGate.QuotaExceeded.selector);
        gate.drawdown(OasisCisternGate.Band.ValleyGrove, 31, address(0x9abc));
    }

    function testValleyGroveEpochCapExceeded() public {
        gate.depositReserve(300);
        gate.drawdown(OasisCisternGate.Band.ValleyGrove, 30, address(0x9abc));
        gate.drawdown(OasisCisternGate.Band.ValleyGrove, 30, address(0x9abc));
        vm.expectRevert(OasisCisternGate.EpochCapExceeded.selector);
        gate.drawdown(OasisCisternGate.Band.ValleyGrove, 1, address(0x9abc));
    }
}
