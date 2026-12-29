// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/InnerriverStageOracle.sol";

contract InnerriverStageOracleTest is Test {
    InnerriverStageOracle oracle;
    address[5] reps;

    function setUp() public {
        for (uint256 i = 0; i < 5; i++) reps[i] = address(uint160(100 + i));
        oracle = new InnerriverStageOracle(reps);
    }

    function testPostAndFinalize() public {
        vm.prank(reps[0]); oracle.postReading(100);
        vm.prank(reps[1]); oracle.postReading(102);
        vm.prank(reps[2]); oracle.postReading(101);
        assertEq(oracle.latestStage(), 101);
    }

    function testStale() public {
        vm.prank(reps[0]); oracle.postReading(100);
        vm.prank(reps[1]); oracle.postReading(102);
        vm.prank(reps[2]); oracle.postReading(101);
        vm.warp(block.timestamp + 4 hours);
        vm.expectRevert(InnerriverStageOracle.Stale.selector);
        oracle.latestStage();
    }

    function testUnauthorized() public {
        vm.expectRevert(InnerriverStageOracle.NotReporter.selector);
        oracle.postReading(100);
    }

    function testUnset() public {
        // no finalized round scenario: warp? Actually round 0 open. Force no finalized by... none. Test meanStage invalid.
        vm.expectRevert(InnerriverStageOracle.InvalidRounds.selector);
        oracle.meanStage(0);
    }
}
