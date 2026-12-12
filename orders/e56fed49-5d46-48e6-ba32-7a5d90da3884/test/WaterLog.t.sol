// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import {WaterLog} from "../src/WaterLog.sol";

contract WaterLogTest is Test {
    event Recorded(uint8 indexed tank, bool healthy, uint8 streak);
    event Quarantined(uint8 indexed tank);
    event Released(uint8 indexed tank);

    WaterLog private waterLog;
    address private aquarist;
    address private outsider;

    function setUp() public {
        aquarist = makeAddr("aquarist");
        outsider = makeAddr("outsider");
        waterLog = new WaterLog();
        waterLog.addAquarist(aquarist);
    }

    function test_healthy_reading_bounds() public {
        vm.warp(1_700_000_000);
        _expectRecorded(1, true, 0);
        _record(1, 780, 0, 220);
        _assertReading(1, 780, 0, 220, 1_700_000_000, true);

        vm.warp(1_700_000_060);
        _expectRecorded(40, true, 0);
        _record(40, 850, 25, 280);
        _assertReading(40, 850, 25, 280, 1_700_000_060, true);
        _assertReading(1, 780, 0, 220, 1_700_000_000, true);
        assertEq(waterLog.streakOf(1), 0);
        assertEq(waterLog.streakOf(40), 0);
        assertFalse(waterLog.quarantined(1));
        assertFalse(waterLog.quarantined(40));
    }

    function test_ph_779_is_unhealthy() public {
        vm.warp(1_700_000_000);
        _record(1, 779, 10, 250);
        _assertReading(1, 779, 10, 250, 1_700_000_000, false);
        assertEq(waterLog.streakOf(1), 1);
    }

    function test_ph_851_is_unhealthy() public {
        _record(1, 851, 10, 250);
        _assertHealth(1, false);
        assertEq(waterLog.streakOf(1), 1);
    }

    function test_ammonia_26_is_unhealthy() public {
        _record(1, 800, 26, 250);
        _assertHealth(1, false);
        assertEq(waterLog.streakOf(1), 1);
    }

    function test_temperature_edges() public {
        _record(1, 800, 10, 219);
        _assertHealth(1, false);
        _record(2, 800, 10, 220);
        _assertHealth(2, true);
        _record(3, 800, 10, 280);
        _assertHealth(3, true);
        _record(4, 800, 10, 281);
        _assertHealth(4, false);
    }

    function test_latest_reading_replaces_all_fields_and_timestamp() public {
        vm.warp(1_700_000_000);
        _record(7, 800, 11, 245);
        _assertReading(7, 800, 11, 245, 1_700_000_000, true);

        vm.warp(1_700_000_060);
        _record(7, 810, 26, 260);
        vm.warp(1_700_000_120);
        _assertReading(7, 810, 26, 260, 1_700_000_060, false);
    }

    function test_unread_tank_has_empty_state() public view {
        _assertReading(1, 0, 0, 0, 0, false);
        assertEq(waterLog.streakOf(1), 0);
        assertFalse(waterLog.quarantined(1));
        assertEq(waterLog.quarantinedTanks().length, 0);
    }

    function test_third_unhealthy_quarantines() public {
        _expectRecorded(5, false, 1);
        _record(5, 779, 10, 250);
        assertEq(waterLog.streakOf(5), 1);
        assertFalse(waterLog.quarantined(5));

        _expectRecorded(5, false, 2);
        _record(5, 800, 26, 250);
        assertEq(waterLog.streakOf(5), 2);
        assertFalse(waterLog.quarantined(5));

        _expectRecorded(5, false, 3);
        vm.expectEmit(true, false, false, true, address(waterLog));
        emit Quarantined(5);
        _record(5, 800, 10, 281);
        assertEq(waterLog.streakOf(5), 3);
        assertTrue(waterLog.quarantined(5));

        vm.recordLogs();
        _record(5, 779, 10, 250);
        assertEq(vm.getRecordedLogs().length, 1);
        assertEq(waterLog.streakOf(5), 4);
        assertTrue(waterLog.quarantined(5));
    }

    function test_healthy_resets_streak() public {
        _record(1, 779, 10, 250);
        _record(2, 779, 10, 250);
        _record(1, 779, 10, 250);
        assertEq(waterLog.streakOf(1), 2);
        assertEq(waterLog.streakOf(2), 1);
        assertFalse(waterLog.quarantined(1));
        assertFalse(waterLog.quarantined(2));

        _expectRecorded(1, true, 0);
        _record(1, 800, 10, 250);
        assertEq(waterLog.streakOf(1), 0);
        assertEq(waterLog.streakOf(2), 1);

        _record(1, 779, 10, 250);
        assertEq(waterLog.streakOf(1), 1);
        assertFalse(waterLog.quarantined(1));
    }

    function test_quarantine_survives_healthy_reading() public {
        _quarantine(6);
        assertTrue(waterLog.quarantined(6));
        _record(6, 800, 10, 250);
        _assertHealth(6, true);
        assertEq(waterLog.streakOf(6), 0);
        assertTrue(waterLog.quarantined(6));
        uint8[] memory listed = waterLog.quarantinedTanks();
        assertEq(listed.length, 1);
        assertEq(uint256(listed[0]), 6);
    }

    function test_release_requires_healthy() public {
        _quarantine(6);
        vm.expectRevert(WaterLog.StillUnhealthy.selector);
        waterLog.release(6);
        assertTrue(waterLog.quarantined(6));
        assertEq(waterLog.streakOf(6), 3);

        _record(6, 800, 10, 250);
        _record(6, 800, 26, 250);
        vm.expectRevert(WaterLog.StillUnhealthy.selector);
        waterLog.release(6);
        assertTrue(waterLog.quarantined(6));
        assertEq(waterLog.streakOf(6), 1);
    }

    function test_release_rejects_unread_tank() public {
        vm.expectRevert(WaterLog.StillUnhealthy.selector);
        waterLog.release(1);
    }

    function test_release_clears_quarantine_and_tank_can_reenter() public {
        _quarantine(6);
        vm.warp(1_700_000_000);
        _record(6, 800, 10, 250);
        vm.expectEmit(true, false, false, true, address(waterLog));
        emit Released(6);
        waterLog.release(6);
        assertFalse(waterLog.quarantined(6));
        assertEq(waterLog.quarantinedTanks().length, 0);
        assertEq(waterLog.streakOf(6), 0);
        _assertReading(6, 800, 10, 250, 1_700_000_000, true);

        vm.recordLogs();
        waterLog.release(6);
        assertEq(vm.getRecordedLogs().length, 0);

        _record(6, 779, 10, 250);
        _record(6, 779, 10, 250);
        assertFalse(waterLog.quarantined(6));
        vm.expectEmit(true, false, false, true, address(waterLog));
        emit Quarantined(6);
        _record(6, 779, 10, 250);
        assertTrue(waterLog.quarantined(6));
    }

    function test_only_aquarist_records() public {
        _record(1, 800, 10, 250);
        _assertHealth(1, true);

        vm.expectRevert(WaterLog.NotAquarist.selector);
        vm.prank(outsider);
        waterLog.record(1, 779, 10, 250);

        vm.expectRevert(WaterLog.NotAquarist.selector);
        waterLog.record(1, 779, 10, 250);

        _assertHealth(1, true);
        assertEq(waterLog.streakOf(1), 0);
    }

    function test_curator_can_grant_and_revoke_recording_access() public {
        assertEq(waterLog.curator(), address(this));
        assertFalse(waterLog.aquarists(outsider));
        waterLog.addAquarist(outsider);
        assertTrue(waterLog.aquarists(outsider));
        vm.prank(outsider);
        waterLog.record(1, 800, 10, 250);
        _assertHealth(1, true);

        waterLog.removeAquarist(outsider);
        assertFalse(waterLog.aquarists(outsider));
        vm.expectRevert(WaterLog.NotAquarist.selector);
        vm.prank(outsider);
        waterLog.record(1, 779, 10, 250);
        _assertHealth(1, true);
        assertTrue(waterLog.aquarists(aquarist));
    }

    function test_only_curator_manages_aquarists() public {
        vm.expectRevert(WaterLog.NotCurator.selector);
        vm.prank(outsider);
        waterLog.addAquarist(outsider);
        assertFalse(waterLog.aquarists(outsider));

        vm.expectRevert(WaterLog.NotCurator.selector);
        vm.prank(aquarist);
        waterLog.removeAquarist(aquarist);
        assertTrue(waterLog.aquarists(aquarist));
    }

    function test_only_curator_releases() public {
        _quarantine(6);
        _record(6, 800, 10, 250);
        vm.expectRevert(WaterLog.NotCurator.selector);
        vm.prank(aquarist);
        waterLog.release(6);
        assertTrue(waterLog.quarantined(6));
    }

    function test_bad_tank() public {
        _assertBadTank(0);
        _assertBadTank(41);
        _assertBadTank(type(uint8).max);
    }

    function test_quarantined_tanks_sorted() public {
        _quarantine(40);
        _quarantine(9);
        _quarantine(1);
        _record(10, 779, 10, 250);
        _record(10, 779, 10, 250);
        _record(9, 800, 10, 250);

        uint8[] memory listed = waterLog.quarantinedTanks();
        assertEq(listed.length, 3);
        assertEq(uint256(listed[0]), 1);
        assertEq(uint256(listed[1]), 9);
        assertEq(uint256(listed[2]), 40);

        waterLog.release(9);
        listed = waterLog.quarantinedTanks();
        assertEq(listed.length, 2);
        assertEq(uint256(listed[0]), 1);
        assertEq(uint256(listed[1]), 40);
    }

    function test_quarantined_tanks_can_list_all_forty() public {
        for (uint8 tank = 40; tank > 0; --tank) {
            _quarantine(tank);
        }

        uint8[] memory listed = waterLog.quarantinedTanks();
        assertEq(listed.length, 40);
        for (uint256 i = 0; i < 40; ++i) {
            assertEq(uint256(listed[i]), i + 1);
        }
    }

    function test_unhealthy_streak_tracks_beyond_uint8_max() public {
        vm.startPrank(aquarist);
        for (uint256 i = 0; i < 256; ++i) {
            waterLog.record(1, 779, 10, 250);
        }
        vm.stopPrank();
        assertEq(waterLog.streakOf(1), 256);
        assertTrue(waterLog.quarantined(1));

        _record(1, 800, 10, 250);
        assertEq(waterLog.streakOf(1), 0);
        assertTrue(waterLog.quarantined(1));
    }

    function _record(uint8 tank, uint16 ph, uint16 ammonia, uint16 temperature) private {
        vm.prank(aquarist);
        waterLog.record(tank, ph, ammonia, temperature);
    }

    function _quarantine(uint8 tank) private {
        for (uint256 i = 0; i < 3; ++i) {
            _record(tank, 779, 10, 250);
        }
    }

    function _expectRecorded(uint8 tank, bool healthy, uint8 streak) private {
        vm.expectEmit(true, false, false, true, address(waterLog));
        emit Recorded(tank, healthy, streak);
    }

    function _assertHealth(uint8 tank, bool expectedHealthy) private view {
        (,,,, bool healthy) = waterLog.lastReading(tank);
        assertEq(healthy, expectedHealthy);
    }

    function _assertReading(
        uint8 tank,
        uint16 expectedPh,
        uint16 expectedAmmonia,
        uint16 expectedTemperature,
        uint64 expectedTime,
        bool expectedHealthy
    ) private view {
        (uint16 ph, uint16 ammonia, uint16 temperature, uint64 at, bool healthy) = waterLog.lastReading(tank);
        assertEq(uint256(ph), uint256(expectedPh));
        assertEq(uint256(ammonia), uint256(expectedAmmonia));
        assertEq(uint256(temperature), uint256(expectedTemperature));
        assertEq(uint256(at), uint256(expectedTime));
        assertEq(healthy, expectedHealthy);
    }

    function _assertBadTank(uint8 tank) private {
        vm.expectRevert(WaterLog.BadTank.selector);
        vm.prank(aquarist);
        waterLog.record(tank, 800, 10, 250);
        vm.expectRevert(WaterLog.BadTank.selector);
        waterLog.release(tank);
        vm.expectRevert(WaterLog.BadTank.selector);
        waterLog.lastReading(tank);
        vm.expectRevert(WaterLog.BadTank.selector);
        waterLog.streakOf(tank);
        vm.expectRevert(WaterLog.BadTank.selector);
        waterLog.quarantined(tank);
    }
}