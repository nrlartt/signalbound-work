// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/TerraceFlowOracle.sol";

contract TerraceFlowOracleTest is Test {
    TerraceFlowOracle oracle;
    address admin = address(0xA);
    address[5] reporters;

    function setUp() public {
        reporters[0] = address(0x1);
        reporters[1] = address(0x2);
        reporters[2] = address(0x3);
        reporters[3] = address(0x4);
        reporters[4] = address(0x5);
        oracle = new TerraceFlowOracle(admin, reporters);
    }

    function testMedianOutOfOrder() public {
        vm.prank(reporters[0]); oracle.submitReading(1, 10);
        vm.prank(reporters[1]); oracle.submitReading(1, 30);
        vm.prank(reporters[2]); oracle.submitReading(1, 20);
        (uint256 v,,) = oracle.getLatest();
        assertEq(v, 20);
    }

    function testDuplicateSubmission() public {
        vm.prank(reporters[0]); oracle.submitReading(1, 10);
        vm.prank(reporters[0]);
        vm.expectRevert(TerraceFlowOracle.AlreadySubmitted.selector);
        oracle.submitReading(1, 20);
    }

    function testInvalidReading() public {
        vm.prank(reporters[0]);
        vm.expectRevert(TerraceFlowOracle.InvalidReading.selector);
        oracle.submitReading(1, 100001);
    }

    function testStale() public {
        vm.prank(reporters[0]); oracle.submitReading(1, 10);
        vm.prank(reporters[1]); oracle.submitReading(1, 20);
        vm.prank(reporters[2]); oracle.submitReading(1, 30);
        vm.warp(block.timestamp + 100);
        assertTrue(oracle.isStale(50));
        assertFalse(oracle.isStale(200));
    }

    function testOpenNextRoundDiscards() public {
        vm.prank(reporters[0]); oracle.submitReading(1, 10);
        vm.prank(admin); oracle.openNextRound();
        vm.prank(reporters[0]);
        vm.expectRevert(TerraceFlowOracle.RoundNotFound.selector);
        oracle.submitReading(1, 20);
    }
}
