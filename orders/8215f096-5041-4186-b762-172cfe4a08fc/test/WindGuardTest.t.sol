// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/WindGuard.sol";

contract MockAnemometer {
    address public owner;

    constructor() {
        owner = msg.sender;
    }

    function isAnemometer() external view returns (bool) {
        return msg.sender == owner;
    }

    function reportToWindGuard(address windGuard, uint8 knots) external {
        WindGuard(windGuard).report(knots);
    }
}

contract WindGuardTest is Test {
    WindGuard public windGuard;
    MockAnemometer public anemometer;
    address public notAnemometer;
    uint32 public constant MAX_AGE = 60;

    function setUp() public {
        anemometer = new MockAnemometer();
        notAnemometer = makeAddr("not_anemometer");
        windGuard = new WindGuard(address(anemometer), MAX_AGE);
    }

    function test_first_reading_sets_gust() public {
        vm.prank(address(anemometer));
        anemometer.reportToWindGuard(address(windGuard), 12);

        (bool ok, uint8 gustMax, uint256 updatedAt) = windGuard.flyable();
        assertTrue(ok);
        assertEq(gustMax, 12);
        assertEq(updatedAt, block.timestamp);
    }

    function test_gust_is_max_of_last_three() public {
        vm.prank(address(anemometer));
        anemometer.reportToWindGuard(address(windGuard), 10);
        anemometer.reportToWindGuard(address(windGuard), 30);
        anemometer.reportToWindGuard(address(windGuard), 20);

        (bool ok, uint8 gustMax, ) = windGuard.flyable();
        assertFalse(ok);
        assertEq(gustMax, 30);
    }

    function test_old_high_reading_drops_out_after_three_more() public {
        vm.prank(address(anemometer));
        anemometer.reportToWindGuard(address(windGuard), 40);
        anemometer.reportToWindGuard(address(windGuard), 5);
        anemometer.reportToWindGuard(address(windGuard), 5);
        anemometer.reportToWindGuard(address(windGuard), 5);

        (bool ok, uint8 gustMax, ) = windGuard.flyable();
        assertTrue(ok);
        assertEq(gustMax, 5);
    }

    function test_25_is_no_fly() public {
        vm.prank(address(anemometer));
        anemometer.reportToWindGuard(address(windGuard), 25);

        (bool ok, uint8 gustMax, ) = windGuard.flyable();
        assertFalse(ok);
        assertEq(gustMax, 25);
    }

    function test_24_is_fly() public {
        vm.prank(address(anemometer));
        anemometer.reportToWindGuard(address(windGuard), 24);

        (bool ok, uint8 gustMax, ) = windGuard.flyable();
        assertTrue(ok);
        assertEq(gustMax, 24);
    }

    function test_range_80_ok_81_reverts() public {
        vm.prank(address(anemometer));
        anemometer.reportToWindGuard(address(windGuard), 80);

        vm.expectRevert(abi.encodeWithSelector(WindGuard.OutOfRange.selector));
        vm.prank(address(anemometer));
        anemometer.reportToWindGuard(address(windGuard), 81);
    }

    function test_not_anemometer() public {
        vm.expectRevert(abi.encodeWithSelector(WindGuard.NotAnemometer.selector));
        vm.prank(notAnemometer);
        windGuard.report(10);
    }

    function test_no_reading_reverts_on_both_views() public {
        vm.expectRevert(abi.encodeWithSelector(WindGuard.NoReading.selector));
        windGuard.flyable();

        vm.expectRevert(abi.encodeWithSelector(WindGuard.NoReading.selector));
        windGuard.lastKnots();
    }

    function test_stale_after_warp() public {
        vm.prank(address(anemometer));
        anemometer.reportToWindGuard(address(windGuard), 10);

        vm.warp(block.timestamp + MAX_AGE + 1);

        vm.expectRevert(abi.encodeWithSelector(WindGuard.Stale.selector, windGuard.updatedAt()));
        windGuard.flyable();
    }

    function test_stale_exactly_max_age() public {
        vm.prank(address(anemometer));
        anemometer.reportToWindGuard(address(windGuard), 10);

        vm.warp(block.timestamp + MAX_AGE);

        vm.expectRevert(abi.encodeWithSelector(WindGuard.Stale.selector, windGuard.updatedAt()));
        windGuard.flyable();
    }

    function test_last_knots_when_stale() public {
        vm.prank(address(anemometer));
        anemometer.reportToWindGuard(address(windGuard), 42);

        vm.warp(block.timestamp + MAX_AGE + 1);

        assertEq(windGuard.lastKnots(), 42);
    }

    function test_readings_held_caps_at_three() public {
        vm.prank(address(anemometer));
        anemometer.reportToWindGuard(address(windGuard), 1);
        assertEq(windGuard.readingsHeld(), 1);
        anemometer.reportToWindGuard(address(windGuard), 2);
        assertEq(windGuard.readingsHeld(), 2);
        anemometer.reportToWindGuard(address(windGuard), 3);
        assertEq(windGuard.readingsHeld(), 3);
        anemometer.reportToWindGuard(address(windGuard), 4);
        assertEq(windGuard.readingsHeld(), 3);
    }
}