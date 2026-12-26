// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/VacuumGaugeOracle.sol";

contract VacuumGaugeOracleTest is Test {
    VacuumGaugeOracle oracle;
    address[5] gauges;

    function setUp() public {
        for (uint256 i = 0; i < 5; i++) gauges[i] = address(uint160(100 + i));
        oracle = new VacuumGaugeOracle(gauges, 60);
    }

    function testFiveGaugeMedian() public {
        for (uint256 i = 0; i < 5; i++) {
            vm.prank(gauges[i]);
            oracle.submitPressure(uint16(200 + i * 100));
        }
        (uint16 m, uint8 c, ) = oracle.quorumMedianMbar();
        assertEq(m, 400);
        assertEq(c, 5);
    }

    function testFourGaugeFallback() public {
        for (uint256 i = 0; i < 4; i++) {
            vm.prank(gauges[i]);
            oracle.submitPressure(uint16(200 + i * 100));
        }
        vm.warp(block.timestamp + 100);
        vm.prank(gauges[4]);
        oracle.submitPressure(1000);
        vm.warp(block.timestamp - 100 + 1);
    }

    function testFourGaugeFallbackClean() public {
        vm.prank(gauges[4]);
        oracle.submitPressure(900);
        vm.warp(block.timestamp + 61);
        for (uint256 i = 0; i < 4; i++) {
            vm.prank(gauges[i]);
            oracle.submitPressure(uint16(300 + i * 50));
        }
        (uint16 m, uint8 c, ) = oracle.quorumMedianMbar();
        assertEq(c, 4);
    }

    function testRevertThreeFresh() public {
        for (uint256 i = 0; i < 3; i++) {
            vm.prank(gauges[i]);
            oracle.submitPressure(500);
        }
        vm.expectRevert(VacuumGaugeOracle.QuorumNotMet.selector);
        oracle.quorumMedianMbar();
    }

    function testZeroGauge() public {
        address[5] memory g = gauges;
        g[0] = address(0);
        vm.expectRevert(VacuumGaugeOracle.ZeroGauge.selector);
        new VacuumGaugeOracle(g, 60);
    }

    function testDuplicateGauge() public {
        address[5] memory g = gauges;
        g[1] = g[0];
        vm.expectRevert(VacuumGaugeOracle.DuplicateGauge.selector);
        new VacuumGaugeOracle(g, 60);
    }

    function testInvalidMaxAge() public {
        vm.expectRevert(VacuumGaugeOracle.InvalidMaxAge.selector);
        new VacuumGaugeOracle(gauges, 10);
    }

    function testRangeRevert() public {
        vm.prank(gauges[0]);
        vm.expectRevert(VacuumGaugeOracle.PressureOutOfRange.selector);
        oracle.submitPressure(100);
    }

    function testNotGauge() public {
        vm.prank(address(999));
        vm.expectRevert(VacuumGaugeOracle.NotGauge.selector);
        oracle.submitPressure(500);
    }
}
