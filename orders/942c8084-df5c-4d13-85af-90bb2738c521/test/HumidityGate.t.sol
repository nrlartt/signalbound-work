// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/HumidityGate.sol";

contract MockSensor is Test {
    HumidityGate public gate;

    constructor(HumidityGate _gate) {
        gate = _gate;
    }

    function pushA(uint16 rhX10) external {
        gate.push(rhX10);
    }

    function pushB(uint16 rhX10) external {
        gate.push(rhX10);
    }
}

contract HumidityGateTest is Test {
    HumidityGate public gate;
    address public sensorA = address(0x1111);
    address public sensorB = address(0x2222);
    uint16 public constant MAX_GAP_X10 = 50;
    uint32 public constant MAX_AGE = 3600;

    function setUp() public {
        gate = new HumidityGate(sensorA, sensorB, MAX_GAP_X10, MAX_AGE);
        vm.deal(sensorA, 1 ether);
        vm.deal(sensorB, 1 ether);
    }

    function testTwoAgreeingSensorsAverageCorrectly() public {
        vm.prank(sensorA);
        gate.push(400);
        vm.prank(sensorB);
        gate.push(402);

        (uint16 rhX10, uint256 asOf) = gate.reading();
        assertEq(rhX10, 401, "average of 400 and 402");
        assertEq(asOf, block.timestamp, "older time");
    }

    function testOddSumRoundsDown() public {
        vm.prank(sensorA);
        gate.push(401);
        vm.prank(sensorB);
        gate.push(402);

        (uint16 rhX10, ) = gate.reading();
        assertEq(rhX10, 401, "803 / 2 rounds down to 401");
    }

    function testDisagreeBeyondMaxGap() public {
        vm.prank(sensorA);
        gate.push(400);
        vm.prank(sensorB);
        gate.push(500);

        vm.expectRevert(abi.encodeWithSelector(HumidityGate.Disagree.selector, 400, 500));
        gate.reading();
    }

    function testMissingSensor() public {
        vm.prank(sensorA);
        gate.push(400);

        vm.expectRevert(HumidityGate.MissingSensor.selector);
        gate.reading();
    }

    function testStaleAfterWarp() public {
        vm.prank(sensorA);
        gate.push(400);
        vm.prank(sensorB);
        gate.push(400);

        vm.warp(block.timestamp + MAX_AGE + 1);

        vm.expectRevert(abi.encodeWithSelector(HumidityGate.Stale.selector, block.timestamp - MAX_AGE - 1));
        gate.reading();
    }

    function testNotSensorRejected() public {
        address intruder = address(0x3333);
        vm.prank(intruder);

        vm.expectRevert(abi.encodeWithSelector(HumidityGate.NotSensor.selector, intruder));
        gate.push(400);
    }

    function testBadReadingAbove1000() public {
        vm.prank(sensorA);

        vm.expectRevert(abi.encodeWithSelector(HumidityGate.BadReading.selector, 1001));
        gate.push(1001);
    }

    function testGlueOkAtBoundaries() public {
        vm.prank(sensorA);
        gate.push(400);
        vm.prank(sensorB);
        gate.push(400);
        assertTrue(gate.glueOk(), "400 is allowed");

        vm.prank(sensorA);
        gate.push(650);
        vm.prank(sensorB);
        gate.push(650);
        assertTrue(gate.glueOk(), "650 is allowed");

        vm.prank(sensorA);
        gate.push(399);
        vm.prank(sensorB);
        gate.push(399);
        assertFalse(gate.glueOk(), "399 is not allowed");

        vm.prank(sensorA);
        gate.push(651);
        vm.prank(sensorB);
        gate.push(651);
        assertFalse(gate.glueOk(), "651 is not allowed");
    }
}