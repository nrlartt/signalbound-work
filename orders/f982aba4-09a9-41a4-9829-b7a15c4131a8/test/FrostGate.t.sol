// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/FrostGate.sol";

contract MockProbe {
    address public frostGate;

    constructor(address _frostGate) {
        frostGate = _frostGate;
    }

    function report(int16 tenthsC) external {
        FrostGate(frostGate).report(tenthsC);
    }
}

contract FrostGateTest is Test {
    FrostGate public frostGate;
    MockProbe public probe;
    address public notProbe = address(0x1234);

    function setUp() public {
        probe = new MockProbe(address(0));
        frostGate = new FrostGate(address(probe), 3600);
    }

    function test_starts_false_after_mild_first_report() public {
        vm.prank(address(probe));
        frostGate.report(15);
        (bool frostFlag, uint256 updatedAt) = frostGate.frostNow();
        assertFalse(frostFlag);
        assertEq(updatedAt, block.timestamp);
    }

    function test_minus_ten_sets_flag() public {
        vm.prank(address(probe));
        frostGate.report(-10);
        (bool frostFlag, ) = frostGate.frostNow();
        assertTrue(frostFlag);
    }

    function test_minus_nine_does_not_set_flag() public {
        vm.prank(address(probe));
        frostGate.report(-9);
        (bool frostFlag, ) = frostGate.frostNow();
        assertFalse(frostFlag);
    }

    function test_two_warm_readings_clear() public {
        vm.prank(address(probe));
        frostGate.report(-10);
        assertTrue(frostGate.frost());
        assertEq(frostGate.warmStreak(), 0);

        vm.prank(address(probe));
        frostGate.report(20);
        assertTrue(frostGate.frost());
        assertEq(frostGate.warmStreak(), 1);

        vm.prank(address(probe));
        frostGate.report(20);
        assertFalse(frostGate.frost());
        assertEq(frostGate.warmStreak(), 0);
    }

    function test_one_warm_reading_keeps_flag() public {
        vm.prank(address(probe));
        frostGate.report(-10);
        vm.prank(address(probe));
        frostGate.report(20);
        assertTrue(frostGate.frost());
        assertEq(frostGate.warmStreak(), 1);
    }

    function test_mild_reading_resets_streak() public {
        vm.prank(address(probe));
        frostGate.report(-10);
        vm.prank(address(probe));
        frostGate.report(20);
        assertEq(frostGate.warmStreak(), 1);

        vm.prank(address(probe));
        frostGate.report(15);
        assertTrue(frostGate.frost());
        assertEq(frostGate.warmStreak(), 0);
    }

    function test_cold_reading_resets_streak() public {
        vm.prank(address(probe));
        frostGate.report(-10);
        vm.prank(address(probe));
        frostGate.report(20);
        assertEq(frostGate.warmStreak(), 1);

        vm.prank(address(probe));
        frostGate.report(-10);
        assertTrue(frostGate.frost());
        assertEq(frostGate.warmStreak(), 0);
    }

    function test_streak_stays_zero_when_flag_false() public {
        vm.prank(address(probe));
        frostGate.report(30);
        assertFalse(frostGate.frost());
        assertEq(frostGate.warmStreak(), 0);

        vm.prank(address(probe));
        frostGate.report(20);
        assertFalse(frostGate.frost());
        assertEq(frostGate.warmStreak(), 0);
    }

    function test_range_bounds_minus301_minus300_400_401() public {
        vm.prank(address(probe));
        vm.expectRevert(FrostGate.OutOfRange.selector);
        frostGate.report(-301);

        vm.prank(address(probe));
        frostGate.report(-300);
        assertEq(frostGate.lastReading(), -300);

        vm.prank(address(probe));
        frostGate.report(400);
        assertEq(frostGate.lastReading(), 400);

        vm.prank(address(probe));
        vm.expectRevert(FrostGate.OutOfRange.selector);
        frostGate.report(401);
    }

    function test_not_probe() public {
        vm.prank(notProbe);
        vm.expectRevert(FrostGate.NotProbe.selector);
        frostGate.report(15);
    }

    function test_stale_after_warp_and_never_reported() public {
        vm.expectRevert(FrostGate.NeverReported.selector);
        frostGate.frostNow();

        vm.prank(address(probe));
        frostGate.report(15);

        vm.warp(block.timestamp + 3601);
        vm.expectRevert(abi.encodeWithSelector(FrostGate.Stale.selector, frostGate.updatedAt()));
        frostGate.frostNow();
    }

    function test_last_reading_works_when_stale() public {
        vm.prank(address(probe));
        frostGate.report(-10);

        vm.warp(block.timestamp + 3601);
        assertEq(frostGate.lastReading(), -10);
    }
}