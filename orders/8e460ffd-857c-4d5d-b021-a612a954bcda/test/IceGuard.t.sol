// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/IceGuard.sol";

contract IceGuardTest is Test {
    IceGuard public iceGuard;
    address public probe = address(0x1234);
    address public other = address(0x5678);
    int16 public constant WARM_AT = -30;
    int16 public constant COOL_AT = -50;
    uint32 public constant MAX_AGE = 60;

    function setUp() public {
        iceGuard = new IceGuard(probe, WARM_AT, COOL_AT, MAX_AGE);
    }

    function test_starts_off_after_cold_reading() public {
        vm.prank(probe);
        iceGuard.report(-60);
        (bool needsCooling, int16 lastTenthsC, uint256 updatedAt) = iceGuard.status();
        assertFalse(needsCooling);
        assertEq(lastTenthsC, -60);
        assertEq(updatedAt, block.timestamp);
    }

    function test_turns_on_at_warm_threshold() public {
        vm.prank(probe);
        iceGuard.report(-60);
        vm.prank(probe);
        iceGuard.report(-30);
        (bool needsCooling, , ) = iceGuard.status();
        assertTrue(needsCooling);
    }

    function test_stays_on_between_thresholds() public {
        vm.prank(probe);
        iceGuard.report(-20);
        vm.prank(probe);
        iceGuard.report(-40);
        (bool needsCooling, , ) = iceGuard.status();
        assertTrue(needsCooling);
    }

    function test_turns_off_at_cool_threshold() public {
        vm.prank(probe);
        iceGuard.report(-20);
        vm.prank(probe);
        iceGuard.report(-50);
        (bool needsCooling, , ) = iceGuard.status();
        assertFalse(needsCooling);
    }

    function test_stays_off_between_thresholds() public {
        vm.prank(probe);
        iceGuard.report(-60);
        vm.prank(probe);
        iceGuard.report(-40);
        (bool needsCooling, , ) = iceGuard.status();
        assertFalse(needsCooling);
    }

    function test_flip_count() public {
        assertEq(iceGuard.flips(), 0);
        vm.prank(probe);
        iceGuard.report(-20);
        assertEq(iceGuard.flips(), 1);
        vm.prank(probe);
        iceGuard.report(-60);
        assertEq(iceGuard.flips(), 2);
        vm.prank(probe);
        iceGuard.report(-20);
        assertEq(iceGuard.flips(), 3);
    }

    function test_bad_thresholds() public {
        vm.expectRevert(abi.encodeWithSelector(IceGuard.BadThresholds.selector));
        new IceGuard(probe, -30, -30, MAX_AGE);
    }

    function test_out_of_range_both_ends() public {
        vm.prank(probe);
        vm.expectRevert(abi.encodeWithSelector(IceGuard.OutOfRange.selector));
        iceGuard.report(-201);

        vm.prank(probe);
        vm.expectRevert(abi.encodeWithSelector(IceGuard.OutOfRange.selector));
        iceGuard.report(101);
    }

    function test_not_probe() public {
        vm.prank(other);
        vm.expectRevert(abi.encodeWithSelector(IceGuard.NotProbe.selector));
        iceGuard.report(-40);
    }

    function test_no_reading() public {
        vm.expectRevert(abi.encodeWithSelector(IceGuard.NoReading.selector));
        iceGuard.status();
    }

    function test_stale_after_max_age() public {
        vm.prank(probe);
        iceGuard.report(-40);
        vm.warp(block.timestamp + MAX_AGE + 1);
        vm.expectRevert(abi.encodeWithSelector(IceGuard.Stale.selector, iceGuard.updatedAt()));
        iceGuard.status();
    }
}