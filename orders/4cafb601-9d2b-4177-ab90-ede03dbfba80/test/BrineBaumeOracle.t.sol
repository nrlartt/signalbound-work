// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/BrineBaumeOracle.sol";

contract BrineBaumeOracleTest is Test {
    BrineBaumeOracle oracle;
    address steward;
    address[5] stations;

    function setUp() public {
        steward = makeAddr("steward");
        stations[0] = makeAddr("station0");
        stations[1] = makeAddr("station1");
        stations[2] = makeAddr("station2");
        stations[3] = makeAddr("station3");
        stations[4] = makeAddr("station4");
        oracle = new BrineBaumeOracle(steward, 3600, 50, stations);
    }

    function _submit(address st, uint256 baume, int256 temp) internal {
        vm.prank(st);
        oracle.submitReport(baume, temp, block.timestamp);
    }

    function testConsensusFromThreeFreshStations() public {
        _submit(stations[0], 1000, 200);
        _submit(stations[1], 1100, 210);
        _submit(stations[2], 1200, 220);

        (uint256 baume, int256 temp, uint256 timestamp) = oracle.readConsensus();
        assertEq(baume, 1100);
        assertEq(temp, 210);
        assertEq(timestamp, block.timestamp);
    }

    function testStaleReadReverts() public {
        _submit(stations[0], 1000, 200);
        _submit(stations[1], 1100, 210);
        _submit(stations[2], 1200, 220);

        vm.warp(block.timestamp + 3601);
        vm.expectRevert(BrineBaumeOracle.StaleReport.selector);
        oracle.readConsensus();
    }

    function testUnauthorizedWriteReverts() public {
        address attacker = makeAddr("attacker");
        vm.prank(attacker);
        vm.expectRevert(BrineBaumeOracle.NotWhitelisted.selector);
        oracle.submitReport(1000, 200, block.timestamp);
    }

    function testUnsetFeedReverts() public {
        vm.expectRevert(BrineBaumeOracle.UnsetFeed.selector);
        oracle.readConsensus();
    }

    function testRainDilutionAlert() public {
        _submit(stations[0], 1200, 200);
        _submit(stations[1], 1200, 210);
        _submit(stations[2], 1200, 220);

        (uint256 initialBaume,,) = oracle.readConsensus();
        assertEq(initialBaume, 1200);

        vm.warp(block.timestamp + 1);

        // First update: values become 1000,1200,1200 -> median remains 1200, no alert.
        _submit(stations[0], 1000, 200);
        (uint256 midBaume,,) = oracle.readConsensus();
        assertEq(midBaume, 1200);

        // Second update: values become 1000,1000,1200 -> median drops to 1000, alert expected.
        vm.expectEmit(false, false, false, true);
        emit BrineBaumeOracle.RainDilutionAlert(1200, 1000, 200);
        vm.prank(stations[1]);
        oracle.submitReport(1000, 210, block.timestamp);

        (uint256 finalBaume,,) = oracle.readConsensus();
        assertEq(finalBaume, 1000);
    }

    function testStewardCanUpdateWhitelist() public {
        address newStation = makeAddr("newStation");
        vm.prank(steward);
        oracle.setStation(0, newStation);
        assertEq(oracle.stations(0), newStation);
    }

    function testUnauthorizedStewardActionReverts() public {
        address attacker = makeAddr("attacker");
        vm.prank(attacker);
        vm.expectRevert(BrineBaumeOracle.Unauthorized.selector);
        oracle.setStation(0, makeAddr("newStation"));
    }
}
