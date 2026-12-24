// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/CryoTelemetryRegistry.sol";

contract CryoTelemetryRegistryTest is Test {
    CryoTelemetryRegistry public registry;
    address public operator = address(0x1234);
    address public nonOperator = address(0x5678);
    uint32 public constant INITIAL_THRESHOLD = 8000;

    function setUp() public {
        vm.prank(operator);
        registry = new CryoTelemetryRegistry(INITIAL_THRESHOLD);
    }

    function testValidLogging() public {
        vm.prank(operator);
        registry.recordCryo(1, 7500, 1000, 500);

        (uint64 timestamp, uint32 stage, uint32 vacuum, uint16 compressor) = registry.getLatest(1);
        assertTrue(timestamp > 0, "timestamp should be set");
        assertEq(stage, 7500, "stage temp should match");
        assertEq(vacuum, 1000, "vacuum should match");
        assertEq(compressor, 500, "compressor should match");
        assertEq(registry.dishReadingCount(1), 1, "reading count should be 1");
        assertFalse(registry.checkWarm(1), "7500 mK should not be warm against 8000 mK threshold");
    }

    function testWarmAlertFlagged() public {
        vm.prank(operator);
        registry.recordCryo(2, 9000, 1200, 600);

        assertTrue(registry.checkWarm(2), "9000 mK should be warm against 8000 mK threshold");
    }

    function testOutOfRangeDishIdReverts() public {
        vm.prank(operator);
        vm.expectRevert(CryoTelemetryRegistry.InvalidDishId.selector);
        registry.recordCryo(0, 7500, 1000, 500);

        vm.prank(operator);
        vm.expectRevert(CryoTelemetryRegistry.InvalidDishId.selector);
        registry.recordCryo(33, 7500, 1000, 500);
    }

    function testOutOfRangeThresholdReverts() public {
        vm.prank(operator);
        vm.expectRevert(CryoTelemetryRegistry.InvalidThreshold.selector);
        registry.setWarmThreshold(4199);

        vm.prank(operator);
        vm.expectRevert(CryoTelemetryRegistry.InvalidThreshold.selector);
        registry.setWarmThreshold(15001);
    }

    function testUnauthorizedCallerReverts() public {
        vm.prank(nonOperator);
        vm.expectRevert(CryoTelemetryRegistry.NotOperator.selector);
        registry.recordCryo(1, 7500, 1000, 500);

        vm.prank(nonOperator);
        vm.expectRevert(CryoTelemetryRegistry.NotOperator.selector);
        registry.setWarmThreshold(9000);
    }

    function testThresholdUpdate() public {
        vm.prank(operator);
        registry.setWarmThreshold(12000);
        assertEq(registry.warmThresholdMilliK(), 12000, "threshold should be updated");

        vm.prank(operator);
        registry.recordCryo(3, 11000, 900, 450);
        assertFalse(registry.checkWarm(3), "11000 mK should not be warm against 12000 mK threshold");

        vm.prank(operator);
        registry.recordCryo(4, 13000, 900, 450);
        assertTrue(registry.checkWarm(4), "13000 mK should be warm against 12000 mK threshold");
    }

    function testInvalidStageTempReverts() public {
        vm.prank(operator);
        vm.expectRevert(CryoTelemetryRegistry.InvalidStageTemp.selector);
        registry.recordCryo(5, 0, 1000, 500);

        vm.prank(operator);
        vm.expectRevert(CryoTelemetryRegistry.InvalidStageTemp.selector);
        registry.recordCryo(5, 300001, 1000, 500);
    }
}
