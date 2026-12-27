// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/RadonCleanroomOracle.sol";

contract RadonCleanroomOracleTest is Test {
    RadonCleanroomOracle oracle;
    address steward;
    address m1; address m2; address m3; address m4; address m5; address m6;

    function setUp() public {
        steward = makeAddr("steward");
        m1 = makeAddr("m1"); m2 = makeAddr("m2"); m3 = makeAddr("m3");
        m4 = makeAddr("m4"); m5 = makeAddr("m5"); m6 = makeAddr("m6");
        oracle = new RadonCleanroomOracle(steward, 3600, 1000);
        vm.startPrank(steward);
        oracle.registerMonitor(m1, 1); oracle.registerMonitor(m2, 1);
        oracle.registerMonitor(m3, 1); oracle.registerMonitor(m4, 1);
        oracle.registerMonitor(m5, 1); oracle.registerMonitor(m6, 1);
        vm.stopPrank();
    }

    function _submitAll(uint256 radon) internal {
        address[6] memory ms = [m1,m2,m3,m4,m5,m6];
        for (uint256 i=0;i<6;i++) {
            vm.prank(ms[i]);
            oracle.submitReading(radon, 0, block.timestamp);
        }
    }

    function testConsensus() public {
        _submitAll(500);
        (uint256 r, ) = oracle.consensus();
        assertEq(r, 500);
    }

    function testStaleRead() public {
        vm.prank(m1); oracle.submitReading(500,0,block.timestamp);
        vm.prank(m2); oracle.submitReading(500,0,block.timestamp);
        vm.prank(m3); oracle.submitReading(500,0,block.timestamp);
        vm.prank(m4); oracle.submitReading(500,0,block.timestamp);
        vm.warp(block.timestamp + 3601);
        vm.expectPartialRevert(RadonCleanroomOracle.InsufficientFreshMonitors.selector);
        oracle.consensus();
    }

    function testUnauthorizedWrite() public {
        vm.prank(makeAddr("stranger"));
        vm.expectRevert(RadonCleanroomOracle.MonitorNotActive.selector);
        oracle.submitReading(1,0,block.timestamp);
    }

    function testUnsetFeed() public {
        // no readings submitted
        vm.expectPartialRevert(RadonCleanroomOracle.InsufficientFreshMonitors.selector);
        oracle.consensus();
    }

    function testRadonExcursion() public {
        _submitAll(2000);
        vm.expectEmit(true,true,false,true);
        emit RadonCleanroomOracle.RadonExcursion(2000, 1000);
        oracle.consensus();
    }
}
