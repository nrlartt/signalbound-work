// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import {AbyssalPressureQuorum} from "../src/AbyssalPressureQuorum.sol";

contract AbyssalPressureQuorumTest is Test {
    AbyssalPressureQuorum public oracle;
    address[5] public buoys;
    address public stranger;
    uint32 public maxAgeSec;

    function setUp() public {
        buoys[0] = makeAddr("buoy1");
        buoys[1] = makeAddr("buoy2");
        buoys[2] = makeAddr("buoy3");
        buoys[3] = makeAddr("buoy4");
        buoys[4] = makeAddr("buoy5");
        stranger = makeAddr("stranger");
        maxAgeSec = 300;
        oracle = new AbyssalPressureQuorum(buoys, maxAgeSec);
    }

    function test_two_fresh_invalid() public {
        vm.prank(buoys[0]);
        oracle.pushPressure(50000);
        vm.prank(buoys[1]);
        oracle.pushPressure(60000);

        (bool valid, uint32 median, uint8 count) = oracle.consensusPressure();
        assertFalse(valid);
        assertEq(median, 0);
        assertEq(count, 2);
    }

    function test_three_fresh_median() public {
        vm.prank(buoys[0]);
        oracle.pushPressure(50000);
        vm.prank(buoys[1]);
        oracle.pushPressure(60000);
        vm.prank(buoys[2]);
        oracle.pushPressure(70000);

        (bool valid, uint32 median, uint8 count) = oracle.consensusPressure();
        assertTrue(valid);
        assertEq(median, 60000);
        assertEq(count, 3);
    }

    function test_four_fresh_middle_average() public {
        vm.prank(buoys[0]);
        oracle.pushPressure(10000);
        vm.prank(buoys[1]);
        oracle.pushPressure(20000);
        vm.prank(buoys[2]);
        oracle.pushPressure(30000);
        vm.prank(buoys[3]);
        oracle.pushPressure(40000);

        (bool valid, uint32 median, uint8 count) = oracle.consensusPressure();
        assertTrue(valid);
        assertEq(median, 25000);
        assertEq(count, 4);
    }

    function test_five_fresh_median() public {
        vm.prank(buoys[0]);
        oracle.pushPressure(10000);
        vm.prank(buoys[1]);
        oracle.pushPressure(20000);
        vm.prank(buoys[2]);
        oracle.pushPressure(30000);
        vm.prank(buoys[3]);
        oracle.pushPressure(40000);
        vm.prank(buoys[4]);
        oracle.pushPressure(50000);

        (bool valid, uint32 median, uint8 count) = oracle.consensusPressure();
        assertTrue(valid);
        assertEq(median, 30000);
        assertEq(count, 5);
    }

    function test_stale_buoy_excluded() public {
        vm.prank(buoys[0]);
        oracle.pushPressure(50000);
        vm.prank(buoys[1]);
        oracle.pushPressure(60000);
        vm.prank(buoys[2]);
        oracle.pushPressure(70000);

        vm.warp(block.timestamp + maxAgeSec + 1);

        vm.prank(buoys[3]);
        oracle.pushPressure(80000);

        (bool valid, uint32 median, uint8 count) = oracle.consensusPressure();
        assertFalse(valid);
        assertEq(median, 0);
        assertEq(count, 1);
    }

    function test_stranger_reverts() public {
        vm.prank(stranger);
        vm.expectRevert(AbyssalPressureQuorum.NotBuoy.selector);
        oracle.pushPressure(50000);
    }

    function test_out_of_range_reverts() public {
        vm.prank(buoys[0]);
        vm.expectRevert(AbyssalPressureQuorum.PressureOutOfRange.selector);
        oracle.pushPressure(999);
    }

    function test_duplicate_buoy_reverts() public {
        address[5] memory badBuoys = [
            buoys[0],
            buoys[0],
            buoys[1],
            buoys[2],
            buoys[3]
        ];
        vm.expectRevert(AbyssalPressureQuorum.BadBuoys.selector);
        new AbyssalPressureQuorum(badBuoys, maxAgeSec);
    }
}
