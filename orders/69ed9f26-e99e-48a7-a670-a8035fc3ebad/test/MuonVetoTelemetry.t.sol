// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/MuonVetoTelemetry.sol";

contract MuonVetoTelemetryTest is Test {
    MuonVetoTelemetry public tel;
    address steward = address(0x1);

    function setUp() public {
        tel = new MuonVetoTelemetry(steward);
    }

    function testUpdateQuadrant() public {
        vm.prank(steward);
        tel.updateQuadrant(1, 100, 200, 5, true, 50);
        MuonVetoTelemetry.Quadrant memory q = tel.getQuadrant(1);
        assertEq(q.quadrantId, 1);
        assertEq(q.muonRatePerSqmHr, 100);
        assertTrue(q.vetoArmed);
    }

    function testFluxSpike() public {
        vm.prank(steward);
        vm.expectEmit(true, false, false, true);
        emit MuonVetoTelemetry.FluxSpike(1, 100, 50);
        tel.updateQuadrant(1, 100, 200, 5, true, 50);
    }

    function testNotSteward() public {
        vm.expectRevert(MuonVetoTelemetry.NotSteward.selector);
        tel.updateQuadrant(1, 100, 200, 5, true, 50);
    }

    function testMultiUpdate() public {
        uint256[] memory ids = new uint256[](2);
        ids[0] = 1; ids[1] = 2;
        uint256[] memory rates = new uint256[](2);
        rates[0] = 10; rates[1] = 20;
        uint256[] memory res = new uint256[](2);
        res[0] = 1; res[1] = 2;
        uint256[] memory hits = new uint256[](2);
        hits[0] = 3; hits[1] = 4;
        bool[] memory armed = new bool[](2);
        armed[0] = true; armed[1] = false;
        vm.prank(steward);
        tel.updateQuadrants(ids, rates, res, hits, armed, 5);
        assertEq(tel.quadrantCount(), 2);
    }
}
