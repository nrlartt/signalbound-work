// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/TwinFog.sol";

contract TwinFogTest is Test {
    TwinFog public fog;
    address public north;
    address public south;
    address public other;
    uint32 public constant MAX_AGE = 100;
    uint32 public constant MAX_SPREAD = 50;

    function setUp() public {
        north = makeAddr("north");
        south = makeAddr("south");
        other = makeAddr("other");
        fog = new TwinFog(north, south, MAX_AGE, MAX_SPREAD);
    }

    function test_missing_north_first() public {
        vm.expectRevert(abi.encodeWithSelector(TwinFog.Missing.selector, north));
        fog.visibility();
    }

    function test_missing_south_after_north_reports() public {
        vm.prank(north);
        fog.report(1000);
        vm.expectRevert(abi.encodeWithSelector(TwinFog.Missing.selector, south));
        fog.visibility();
    }

    function test_lower_reading_wins() public {
        vm.prank(north);
        fog.report(1000);
        vm.prank(south);
        fog.report(950);
        (uint32 metres, uint8 hornSeconds, uint256 oldestAt) = fog.visibility();
        assertEq(metres, 950);
        assertEq(hornSeconds, 30);
        assertTrue(oldestAt > 0);
    }

    function test_horn_30_at_999() public {
        vm.prank(north);
        fog.report(999);
        vm.prank(south);
        fog.report(1000);
        (uint32 metres, uint8 hornSeconds, ) = fog.visibility();
        assertEq(metres, 999);
        assertEq(hornSeconds, 30);
    }

    function test_horn_60_at_1000() public {
        vm.prank(north);
        fog.report(1000);
        vm.prank(south);
        fog.report(1000);
        (uint32 metres, uint8 hornSeconds, ) = fog.visibility();
        assertEq(metres, 1000);
        assertEq(hornSeconds, 60);
    }

    function test_horn_off_at_2000() public {
        vm.prank(north);
        fog.report(2000);
        vm.prank(south);
        fog.report(2000);
        (uint32 metres, uint8 hornSeconds, ) = fog.visibility();
        assertEq(metres, 2000);
        assertEq(hornSeconds, 0);
    }

    function test_spread_equal_to_max_ok() public {
        vm.prank(north);
        fog.report(1000);
        vm.prank(south);
        fog.report(1050);
        (uint32 metres, , ) = fog.visibility();
        assertEq(metres, 1000);
    }

    function test_spread_over_max_disagrees() public {
        vm.prank(north);
        fog.report(1000);
        vm.prank(south);
        fog.report(1051);
        vm.expectRevert(abi.encodeWithSelector(TwinFog.Disagree.selector, 1000, 1051));
        fog.visibility();
    }

    function test_stale_after_warp_names_sensor() public {
        vm.prank(north);
        fog.report(1000);
        vm.prank(south);
        fog.report(1000);
        vm.warp(block.timestamp + MAX_AGE + 1);
        vm.expectRevert(abi.encodeWithSelector(TwinFog.Stale.selector, north, fog.at(north)));
        fog.visibility();
    }

    function test_not_sensor() public {
        vm.prank(other);
        vm.expectRevert(abi.encodeWithSelector(TwinFog.NotSensor.selector, other));
        fog.report(1000);
    }

    function test_out_of_range_20001() public {
        vm.prank(north);
        vm.expectRevert(abi.encodeWithSelector(TwinFog.OutOfRange.selector, 20001));
        fog.report(20001);
    }

    function test_raw_ignores_staleness() public {
        vm.prank(north);
        fog.report(1000);
        uint256 reportedAt = fog.at(north);
        vm.warp(block.timestamp + MAX_AGE + 1);
        (uint32 metres, uint256 at) = fog.rawOf(north);
        assertEq(metres, 1000);
        assertEq(at, reportedAt);
    }
}
