// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/CoastalDewpointOracle.sol";

contract CoastalDewpointOracleTest is Test {
    CoastalDewpointOracle public oracle;
    address public writer;

    function setUp() public {
        writer = makeAddr("writer");
        oracle = new CoastalDewpointOracle(writer, 3600, 500);
        vm.startPrank(writer);
        for (uint256 i = 0; i < 7; i++) {
            address sensor = address(uint160(10 + i));
            oracle.addSensor(sensor);
        }
        vm.stopPrank();
        vm.warp(1_000_000);
    }

    function _submitAll(uint256 baseHumidity) internal {
        for (uint256 i = 0; i < 7; i++) {
            address sensor = address(uint160(10 + i));
            vm.prank(sensor);
            oracle.submit(baseHumidity + i * 10, 100 + i, block.timestamp);
        }
    }

    function testConsensusHappyPath() public {
        _submitAll(5000);
        (uint256 humidityBps, uint256 lwcMgM3) = oracle.consensus();
        // 7 readings: 5000,5010,5020,5030,5040,5050,5060; drop min 5000 and max 5060
        // remaining: 5010,5020,5030,5040,5050 sum=25150 avg=5030
        assertEq(humidityBps, 5030);
        // lwc: 100..106 drop 100 and 106 remaining 101,102,103,104,105 sum=515 avg=103
        assertEq(lwcMgM3, 103);
    }

    function testStale() public {
        // Stale submission is refused: timestamp older than maxAgeSeconds.
        address sensor = address(uint160(10));
        vm.prank(sensor);
        vm.expectRevert(abi.encodeWithSelector(CoastalDewpointOracle.StaleTimestamp.selector, block.timestamp - 7201, block.timestamp));
        oracle.submit(5000, 100, block.timestamp - 7201);
    }

    function testStaleReadRefused() public {
        // After readings expire, consensus must refuse to serve a stale aggregate.
        _submitAll(5000);
        vm.warp(block.timestamp + 3601);
        vm.expectRevert(abi.encodeWithSelector(CoastalDewpointOracle.InsufficientFreshSensors.selector, 0, 5));
        oracle.consensus();
    }

    function testUnauthorizedSubmit() public {
        address unknown = makeAddr("unknown");
        vm.prank(unknown);
        vm.expectRevert(CoastalDewpointOracle.NotAuthorizedSensor.selector);
        oracle.submit(1000, 100, block.timestamp);
    }

    function testUnsetFeed() public {
        // No submissions at all: feed is unset, reader must refuse.
        CoastalDewpointOracle empty = new CoastalDewpointOracle(writer, 3600, 500);
        vm.expectRevert(abi.encodeWithSelector(CoastalDewpointOracle.InsufficientFreshSensors.selector, 0, 5));
        empty.consensus();
    }

    function testUnauthorizedRegistryChange() public {
        address attacker = makeAddr("attacker");
        vm.prank(attacker);
        vm.expectRevert(CoastalDewpointOracle.NotWriter.selector);
        oracle.addSensor(makeAddr("newSensor"));
    }

    function testRemoveSensorAndInsufficientFresh() public {
        _submitAll(5000);
        vm.startPrank(writer);
        oracle.removeSensor(address(uint160(10)));
        oracle.removeSensor(address(uint160(11)));
        oracle.removeSensor(address(uint160(12)));
        vm.stopPrank();
        // Only 4 authorized sensors remain; even if fresh, consensus must refuse.
        vm.expectRevert(abi.encodeWithSelector(CoastalDewpointOracle.InsufficientFreshSensors.selector, 4, 5));
        oracle.consensus();
    }

    function testAnomalyEvent() public {
        _submitAll(1000);
        // Make one sensor report an extreme high to create large spread.
        address sensor = address(uint160(10));
        vm.prank(sensor);
        oracle.submit(9000, 100, block.timestamp);
        // Fresh readings humidities: 9000,1010,1020,1030,1040,1050,1060. min=1010 max=9000 spread=7990
        vm.expectEmit(false, false, false, true);
        emit CoastalDewpointOracle.DewpointAnomaly(7990, 500, 1010, 9000);
        oracle.consensus();
    }

    function testBoundsCheckHumidity() public {
        address sensor = address(uint160(10));
        vm.prank(sensor);
        vm.expectRevert(abi.encodeWithSelector(CoastalDewpointOracle.HumidityOutOfBounds.selector, 10001));
        oracle.submit(10001, 100, block.timestamp);
    }

    function testFutureTimestampRejected() public {
        address sensor = address(uint160(10));
        vm.prank(sensor);
        vm.expectRevert(abi.encodeWithSelector(CoastalDewpointOracle.FutureTimestamp.selector, block.timestamp + 1, block.timestamp));
        oracle.submit(5000, 100, block.timestamp + 1);
    }
}
