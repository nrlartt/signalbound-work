// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/MonsoonLevelLog.sol";

contract MonsoonLevelLogTest is Test {
    MonsoonLevelLog internal logContract;
    address internal keeper;
    address internal stranger;

    function setUp() public {
        keeper = makeAddr("keeper");
        stranger = makeAddr("stranger");
        logContract = new MonsoonLevelLog(keeper);
    }

    function testConstructorSetsKeeper() public {
        assertEq(logContract.keeper(), keeper);
        assertEq(logContract.totalReadings(), 0);
    }

    function testKeeperCanRecord() public {
        vm.prank(keeper);
        logContract.record(123);

        assertEq(logContract.latestLevel(), 123);
        assertEq(logContract.latestTimestamp(), block.timestamp);
        assertEq(logContract.totalReadings(), 1);
    }

    function testNonKeeperCannotRecord() public {
        vm.prank(stranger);
        vm.expectRevert(MonsoonLevelLog.NotKeeper.selector);
        logContract.record(10);
    }

    function testLevelAbove5000Reverts() public {
        vm.prank(keeper);
        vm.expectRevert(abi.encodeWithSelector(MonsoonLevelLog.LevelTooHigh.selector, 5001));
        logContract.record(5001);
    }

    function testLevelExactly5000Accepted() public {
        vm.prank(keeper);
        logContract.record(5000);
        assertEq(logContract.latestLevel(), 5000);
    }

    function testMultipleReadingsIncrementTotal() public {
        vm.startPrank(keeper);
        logContract.record(10);
        logContract.record(20);
        vm.stopPrank();

        assertEq(logContract.latestLevel(), 20);
        assertEq(logContract.totalReadings(), 2);
    }

    function testEmitsLevelRecorded() public {
        vm.prank(keeper);
        vm.expectEmit(false, false, false, true);
        emit MonsoonLevelLog.LevelRecorded(42, block.timestamp);
        logContract.record(42);
    }

    function testRejectsDirectEth() public {
        (bool ok, ) = payable(address(logContract)).call{value: 1 ether}(new bytes(0));
        assertFalse(ok);
    }
}
