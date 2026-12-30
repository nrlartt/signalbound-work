// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/SpringTemperatureLog.sol";

contract SpringTemperatureLogTest is Test {
    SpringTemperatureLog log_;
    address keeper;
    address other;

    function setUp() public {
        keeper = makeAddr("keeper");
        other = makeAddr("other");
    }

    function _deployAs(address who) internal returns (SpringTemperatureLog) {
        vm.prank(who);
        return new SpringTemperatureLog();
    }

    function testKeeperIsDeployer() public {
        SpringTemperatureLog l = _deployAs(keeper);
        assertEq(l.keeper(), keeper);
    }

    function testRecordStoresAndEmits() public {
        SpringTemperatureLog l = _deployAs(keeper);
        vm.prank(keeper);
        vm.expectEmit(true, true, true, true);
        emit SpringTemperatureLog.ReadingAdded(123, block.timestamp);
        l.record(123);
        assertEq(l.newestReading(), 123);
        assertEq(l.newestTimestamp(), block.timestamp);
        assertEq(l.readingCount(), 1);
    }

    function testNonKeeperReverts() public {
        SpringTemperatureLog l = _deployAs(keeper);
        vm.prank(other);
        vm.expectRevert(SpringTemperatureLog.NotKeeper.selector);
        l.record(10);
    }

    function testTooHighReverts() public {
        SpringTemperatureLog l = _deployAs(keeper);
        vm.prank(keeper);
        vm.expectRevert(SpringTemperatureLog.ReadingTooHigh.selector);
        l.record(1001);
    }

    function testEthRejected() public {
        SpringTemperatureLog l = _deployAs(keeper);
        (bool ok, ) = payable(address(l)).call{value: 1 ether}(new bytes(0));
        assertFalse(ok);
    }

    function testMultipleReadings() public {
        SpringTemperatureLog l = _deployAs(keeper);
        vm.startPrank(keeper);
        l.record(10);
        l.record(20);
        vm.stopPrank();
        assertEq(l.readingCount(), 2);
        assertEq(l.newestReading(), 20);
    }
}
