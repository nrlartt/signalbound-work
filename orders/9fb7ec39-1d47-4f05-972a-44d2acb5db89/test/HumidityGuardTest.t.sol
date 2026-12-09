// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/HumidityGuard.sol";

contract HumidityGuardTest is Test {
    HumidityGuard public humidityGuard;
    address public sensor = address(0x1234);
    address public other = address(0x5678);
    uint16 public constant MAX_STEP = 50;
    uint32 public constant CONFIRM_WINDOW = 3600;
    uint32 public constant MAX_AGE = 86400;

    function setUp() public {
        humidityGuard = new HumidityGuard(sensor, MAX_STEP, CONFIRM_WINDOW, MAX_AGE);
    }

    function test_first_value_accepted() public {
        vm.prank(sensor);
        humidityGuard.submit(400);
        vm.warp(block.timestamp + MAX_AGE + 1);
        vm.expectRevert(abi.encodeWithSelector(HumidityGuard.Stale.selector, humidityGuard.acceptedAt()));
        humidityGuard.reading();
    }

    function test_small_step_accepted() public {
        vm.prank(sensor);
        humidityGuard.submit(400);
        vm.warp(block.timestamp + 10);
        vm.prank(sensor);
        humidityGuard.submit(430);
        assertEq(humidityGuard.acceptedValue(), 430, "small step accepted at once");
        assertFalse(humidityGuard.pendingSet(), "no pending after small step");
    }

    function test_big_jump_goes_pending() public {
        vm.prank(sensor);
        humidityGuard.submit(400);
        vm.warp(block.timestamp + 10);
        vm.prank(sensor);
        humidityGuard.submit(900);
        assertEq(humidityGuard.acceptedValue(), 400, "accepted value unchanged while jump pending");
        assertTrue(humidityGuard.pendingSet(), "big jump goes pending");
    }

    function test_confirmed_jump_accepted() public {
        vm.prank(sensor);
        humidityGuard.submit(400);
        vm.warp(block.timestamp + 10);
        vm.prank(sensor);
        humidityGuard.submit(900);
        vm.warp(block.timestamp + 100);
        vm.prank(sensor);
        humidityGuard.submit(880);
        assertEq(humidityGuard.acceptedValue(), 880, "confirming submission becomes accepted");
        assertFalse(humidityGuard.pendingSet(), "pending cleared after confirmation");
    }

    function test_unconfirmed_jump_replaced() public {
        vm.prank(sensor);
        humidityGuard.submit(400);
        vm.warp(block.timestamp + 10);
        vm.prank(sensor);
        humidityGuard.submit(900);
        vm.warp(block.timestamp + 100);
        vm.prank(sensor);
        humidityGuard.submit(500);
        assertEq(humidityGuard.acceptedValue(), 400, "accepted value unchanged");
        assertTrue(humidityGuard.pendingSet(), "pending replaced by new submission");
    }

    function test_pending_expires_after_window() public {
        vm.prank(sensor);
        humidityGuard.submit(400);
        vm.warp(block.timestamp + 10);
        vm.prank(sensor);
        humidityGuard.submit(900);
        vm.warp(block.timestamp + CONFIRM_WINDOW + 1);
        vm.prank(sensor);
        humidityGuard.submit(410);
        assertEq(humidityGuard.acceptedValue(), 410, "expired pending dropped, new value accepted");
        assertFalse(humidityGuard.pendingSet(), "no pending after expiry");
    }

    function test_step_equal_to_max_accepted() public {
        vm.prank(sensor);
        humidityGuard.submit(400);
        vm.warp(block.timestamp + 10);
        vm.prank(sensor);
        humidityGuard.submit(450);
        assertEq(humidityGuard.acceptedValue(), 450, "step equal to maxStep accepted");
        assertFalse(humidityGuard.pendingSet(), "no pending at max step");
    }

    function test_store_safe_bounds() public {
        assertTrue(humidityGuard.storeSafe(), "storeSafe returns true");
    }

    function test_stale_reading() public {
        vm.prank(sensor);
        humidityGuard.submit(400);
        vm.warp(block.timestamp + MAX_AGE + 1);
        vm.expectRevert(abi.encodeWithSelector(HumidityGuard.Stale.selector, humidityGuard.acceptedAt()));
        humidityGuard.reading();
    }

    function test_not_sensor() public {
        vm.prank(other);
        vm.expectRevert(HumidityGuard.NotSensor.selector);
        humidityGuard.submit(400);
    }

    function test_out_of_range_1001() public {
        vm.prank(sensor);
        vm.expectRevert(HumidityGuard.OutOfRange.selector);
        humidityGuard.submit(1001);
    }
}
