// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/VatPhOracle.sol";

contract VatPhOracleTest is Test {
    VatPhOracle public oracle;
    address[] public sensorAddrs;
    address public outsider;

    function setUp() public {
        sensorAddrs = new address[](3);
        sensorAddrs[0] = makeAddr("sensor0");
        sensorAddrs[1] = makeAddr("sensor1");
        sensorAddrs[2] = makeAddr("sensor2");
        outsider = makeAddr("outsider");
        address[3] memory sensors = [
            address(uint160(sensorAddrs[0])),
            address(uint160(sensorAddrs[1])),
            address(uint160(sensorAddrs[2]))
        ];
        oracle = new VatPhOracle(sensors, 3600, 1000, 1200);
    }

    function test_empty_not_ready() public {
        (uint8 fresh, uint16 medianPh, bool ready) = oracle.vatState();
        assertEq(fresh, 0);
        assertEq(medianPh, 0);
        assertFalse(ready);
    }

    function test_three_sensors_median() public {
        vm.prank(sensorAddrs[0]);
        oracle.submit(1080);
        vm.prank(sensorAddrs[1]);
        oracle.submit(1110);
        vm.prank(sensorAddrs[2]);
        oracle.submit(1350);

        (uint8 fresh, uint16 medianPh, bool ready) = oracle.vatState();
        assertEq(fresh, 3);
        assertEq(medianPh, 1110);
        assertTrue(ready);
    }

    function test_two_sensors_average() public {
        vm.prank(sensorAddrs[0]);
        oracle.submit(1000);
        vm.prank(sensorAddrs[1]);
        oracle.submit(1004);

        (uint8 fresh, uint16 medianPh, bool ready) = oracle.vatState();
        assertEq(fresh, 2);
        assertEq(medianPh, 1002);
        assertTrue(ready);
    }

    function test_old_reading_ignored() public {
        vm.prank(sensorAddrs[0]);
        oracle.submit(1080);
        vm.prank(sensorAddrs[1]);
        oracle.submit(1110);
        vm.prank(sensorAddrs[2]);
        oracle.submit(1350);

        vm.warp(block.timestamp + 3601);

        (uint8 fresh, uint16 medianPh, bool ready) = oracle.vatState();
        assertEq(fresh, 0);
        assertEq(medianPh, 0);
        assertFalse(ready);
    }

    function test_bounds_inclusive() public {
        address[3] memory sensors = [
            address(uint160(sensorAddrs[0])),
            address(uint160(sensorAddrs[1])),
            address(uint160(sensorAddrs[2]))
        ];
        VatPhOracle inclusive = new VatPhOracle(sensors, 3600, 1000, 1400);

        vm.prank(sensorAddrs[0]);
        inclusive.submit(1000);
        vm.prank(sensorAddrs[1]);
        inclusive.submit(1400);

        (uint8 fresh, uint16 medianPh, bool ready) = inclusive.vatState();
        assertEq(fresh, 2);
        assertEq(medianPh, 1200);
        assertTrue(ready);
    }

    function test_require_stale_reverts() public {
        // Submit two readings, then warp time past maxAge so they become stale.
        vm.prank(sensorAddrs[0]);
        oracle.submit(1100);
        vm.prank(sensorAddrs[1]);
        oracle.submit(1100);
        vm.warp(block.timestamp + 3601);
        // Now vatState returns fresh=0, ready=false.
        vm.expectRevert(abi.encodeWithSelector(VatPhOracle.StaleVat.selector, 0));
        oracle.requireReady();
    }

    function test_require_out_of_range_reverts() public {
        // Submit two readings that are out of the minPh/maxPh range.
        vm.prank(sensorAddrs[0]);
        oracle.submit(900);
        vm.prank(sensorAddrs[1]);
        oracle.submit(900);

        vm.expectRevert(abi.encodeWithSelector(VatPhOracle.OutOfRange.selector, 900));
        oracle.requireReady();
    }

    function test_outsider_reverts() public {
        vm.expectRevert(abi.encodeWithSelector(VatPhOracle.NotSensor.selector));
        vm.prank(outsider);
        oracle.submit(1100);
    }
}
