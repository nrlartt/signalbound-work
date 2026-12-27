// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/KarstTurbidityOracle.sol";

contract KarstTurbidityOracleTest is Test {
    KarstTurbidityOracle oracle;
    address steward;
    address[5] probes;

    function setUp() public {
        steward = address(this);
        for (uint256 i = 0; i < 5; i++) probes[i] = makeAddr(string(abi.encodePacked("probe", i)));
        oracle = new KarstTurbidityOracle(probes, 3600, 100);
    }

    function testIngestAndMedian() public {
        for (uint256 i = 0; i < 3; i++) {
            vm.prank(probes[i]);
            oracle.ingest(10 + uint256(i), 20);
        }
        assertEq(oracle.medianTurbidity(), 11);
    }

    function testUnauthorizedWrite() public {
        vm.prank(makeAddr("stranger"));
        vm.expectRevert(KarstTurbidityOracle.ProbeNotAllowed.selector);
        oracle.ingest(1, 2);
    }

    function testStaleRead() public {
        for (uint256 i = 0; i < 3; i++) {
            vm.prank(probes[i]);
            oracle.ingest(10, 20);
        }
        vm.warp(block.timestamp + 3601);
        vm.expectRevert(KarstTurbidityOracle.InsufficientFreshProbes.selector);
        oracle.medianTurbidity();
    }

    function testUnsetFeed() public {
        vm.expectRevert(KarstTurbidityOracle.InsufficientFreshProbes.selector);
        oracle.medianTurbidity();
    }

    function testSurgeEvent() public {
        for (uint256 i = 0; i < 3; i++) {
            vm.prank(probes[i]);
            oracle.ingest(200, 20);
        }
        vm.expectEmit(true, true, false, true);
        emit KarstTurbidityOracle.FlashFloodSurge(200, 100);
        oracle.publishSurge();
    }
}
