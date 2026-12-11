// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/SpinSpeed.sol";

contract SpinSpeedTest is Test {
    SpinSpeed public feed;
    address public primary = makeAddr("primary");
    address public backup = makeAddr("backup");
    address public other = makeAddr("other");
    uint32 public constant MAX_AGE = 60 seconds;
    uint16 public constant TOLERANCE = 5;

    function setUp() public {
        feed = new SpinSpeed(primary, backup, MAX_AGE, TOLERANCE);
    }

    function test_primary_used_when_fresh() public {
        vm.prank(primary);
        feed.report(100);
        (uint16 centiRpm, bool fromBackup, bool disputed) = feed.speed();
        assertEq(centiRpm, 100);
        assertFalse(fromBackup);
        assertFalse(disputed);
    }

    function test_backup_used_when_primary_stale() public {
        vm.prank(primary);
        feed.report(100);
        vm.warp(block.timestamp + MAX_AGE + 1);
        vm.prank(backup);
        feed.report(200);
        (uint16 centiRpm, bool fromBackup, bool disputed) = feed.speed();
        assertEq(centiRpm, 200);
        assertTrue(fromBackup);
        assertFalse(disputed);
    }

    function test_both_stale_reverts_with_times() public {
        vm.expectRevert(abi.encodeWithSelector(SpinSpeed.BothStale.selector, 0, 0));
        feed.speed();
    }

    function test_never_reported_counts_as_stale() public {
        vm.prank(backup);
        feed.report(70);
        vm.warp(block.timestamp + MAX_AGE + 1);
        vm.expectRevert(abi.encodeWithSelector(SpinSpeed.BothStale.selector, 0, uint256(block.timestamp - MAX_AGE - 1)));
        feed.speed();
    }

    function test_disputed_over_tolerance() public {
        vm.prank(primary);
        feed.report(100);
        vm.prank(backup);
        feed.report(110);
        (, , bool disputed) = feed.speed();
        assertTrue(disputed);
    }

    function test_not_disputed_at_tolerance() public {
        vm.prank(primary);
        feed.report(100);
        vm.prank(backup);
        feed.report(105);
        (, , bool disputed) = feed.speed();
        assertFalse(disputed);
    }

    function test_not_disputed_when_one_stale() public {
        vm.prank(primary);
        feed.report(100);
        vm.warp(block.timestamp + MAX_AGE + 1);
        vm.prank(backup);
        feed.report(200);
        (, , bool disputed) = feed.speed();
        assertFalse(disputed);
    }

    function test_safe_to_board_at_50() public {
        vm.prank(primary);
        feed.report(50);
        assertTrue(feed.safeToBoard());
    }

    function test_not_safe_at_51() public {
        vm.prank(primary);
        feed.report(51);
        assertFalse(feed.safeToBoard());
    }

    function test_not_tacho() public {
        vm.prank(other);
        vm.expectRevert(abi.encodeWithSelector(SpinSpeed.NotTacho.selector, other));
        feed.report(100);
    }

    function test_out_of_range_1201() public {
        vm.prank(primary);
        vm.expectRevert(abi.encodeWithSelector(SpinSpeed.OutOfRange.selector, 1201));
        feed.report(1201);
    }
}
