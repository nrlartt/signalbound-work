// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import {TipBucket} from "../src/TipBucket.sol";

contract MockGaugeLogger {
    function report(TipBucket gauge, uint16 counter) external {
        gauge.push(counter);
    }
}

contract TipBucketTest is Test {
    TipBucket internal bucket;
    MockGaugeLogger internal gaugeLogger;
    address internal outsider;

    uint32 internal constant STALE_AFTER = 3600;
    uint32 internal constant START_DAY = 20000;
    uint256 internal constant START_TIME = uint256(START_DAY) * 86400 + 12 hours;

    event BaselineSet(uint16 counter, uint64 at);
    event ObservationRecorded(uint32 indexed day, uint16 counter, uint16 tips, uint64 at);

    function setUp() public {
        vm.warp(START_TIME);
        gaugeLogger = new MockGaugeLogger();
        outsider = makeAddr("outsider");
        bucket = new TipBucket(address(gaugeLogger), STALE_AFTER);
    }

    function _push(uint16 counter) internal {
        gaugeLogger.report(bucket, counter);
    }

    function _assertLastPush(uint16 expectedCounter, uint64 expectedAt) internal view {
        (uint16 counter, uint64 at) = bucket.lastPush();
        assertEq(uint256(counter), uint256(expectedCounter), "Unexpected counter");
        assertEq(uint256(at), uint256(expectedAt), "Unexpected observation timestamp");
    }

    function _assertStatus(bool expectedLive, uint64 expectedAge) internal view {
        (bool live, uint64 age) = bucket.status();
        assertEq(live, expectedLive, "Unexpected liveness");
        assertEq(uint256(age), uint256(expectedAge), "Unexpected observation age");
    }

    function _assertRainfall(uint256 expectedTotal, uint32 day, uint256 expectedDaily) internal view {
        assertEq(bucket.totalTenthsMm(), expectedTotal, "Unexpected cumulative rainfall");
        assertEq(bucket.dayTenthsMm(day), expectedDaily, "Unexpected daily rainfall");
    }

    function test_constructor_configuration() public view {
        assertEq(bucket.logger(), address(gaugeLogger));
        assertEq(uint256(bucket.staleAfter()), uint256(STALE_AFTER));
        assertEq(uint256(bucket.MAX_TIPS_PER_PUSH()), 2000);
        assertEq(bucket.TENTHS_MM_PER_TIP(), 2);
    }

    function test_uninitialized_gauge_is_silent() public {
        _assertLastPush(0, 0);
        _assertStatus(false, 0);
        _assertRainfall(0, START_DAY, 0);
        assertEq(bucket.dayTenthsMm(START_DAY - 1), 0);
        vm.expectRevert(abi.encodeWithSelector(TipBucket.GaugeSilent.selector, uint64(0)));
        bucket.requireLive();
    }

    function test_first_push_sets_baseline() public {
        vm.expectEmit(false, false, false, true, address(bucket));
        emit BaselineSet(65530, uint64(START_TIME));
        _push(65530);

        _assertLastPush(65530, uint64(START_TIME));
        _assertRainfall(0, START_DAY, 0);
        _assertStatus(true, 0);
        bucket.requireLive();
    }

    function test_zero_counter_is_valid_baseline() public {
        _push(0);
        _assertLastPush(0, uint64(START_TIME));
        _assertStatus(true, 0);
        _assertRainfall(0, START_DAY, 0);

        vm.warp(START_TIME + 1);
        _push(1);
        _assertRainfall(2, START_DAY, 2);
        _assertLastPush(1, uint64(START_TIME + 1));
    }

    function test_simple_increase() public {
        _push(100);
        vm.warp(START_TIME + 60);

        vm.expectEmit(true, false, false, true, address(bucket));
        emit ObservationRecorded(START_DAY, 107, 7, uint64(START_TIME + 60));
        _push(107);

        _assertRainfall(14, START_DAY, 14);
        _assertLastPush(107, uint64(START_TIME + 60));
        _assertStatus(true, 0);

        vm.warp(START_TIME + 120);
        _push(110);
        _assertRainfall(20, START_DAY, 20);
        _assertLastPush(110, uint64(START_TIME + 120));
        assertEq(bucket.dayTenthsMm(START_DAY + 1), 0);
    }

    function test_wraparound_counts_tips() public {
        _push(65530);
        vm.warp(START_TIME + 30);

        vm.expectEmit(true, false, false, true, address(bucket));
        emit ObservationRecorded(START_DAY, 4, 10, uint64(START_TIME + 30));
        _push(4);

        // Six tips reach zero and four more reach four. Ten tips equal 2.0 mm.
        _assertRainfall(20, START_DAY, 20);
        _assertLastPush(4, uint64(START_TIME + 30));

        vm.warp(START_TIME + 60);
        _push(9);
        _assertRainfall(30, START_DAY, 30);
    }

    function test_max_counter_to_zero_is_one_tip() public {
        _push(type(uint16).max);
        vm.warp(START_TIME + 1);
        _push(0);
        _assertRainfall(2, START_DAY, 2);
        _assertLastPush(0, uint64(START_TIME + 1));
        _assertStatus(true, 0);
    }

    function test_zero_change_adds_nothing() public {
        _push(500);
        _push(508);
        _assertRainfall(16, START_DAY, 16);

        vm.warp(START_TIME + uint256(STALE_AFTER) + 1);
        _assertStatus(false, uint64(STALE_AFTER) + 1);

        vm.expectEmit(true, false, false, true, address(bucket));
        emit ObservationRecorded(START_DAY, 508, 0, uint64(START_TIME + uint256(STALE_AFTER) + 1));
        _push(508);

        _assertRainfall(16, START_DAY, 16);
        _assertLastPush(508, uint64(START_TIME + uint256(STALE_AFTER) + 1));
        _assertStatus(true, 0);
        bucket.requireLive();
    }

    function test_implausible_jump_reverts() public {
        _push(100);
        vm.warp(START_TIME + 10);
        _push(110);
        _assertRainfall(20, START_DAY, 20);

        vm.warp(START_TIME + 70);
        vm.expectRevert(abi.encodeWithSelector(TipBucket.Implausible.selector, uint16(110), uint16(2111)));
        vm.prank(address(gaugeLogger));
        bucket.push(2111);

        _assertRainfall(20, START_DAY, 20);
        _assertLastPush(110, uint64(START_TIME + 10));
        _assertStatus(true, 60);

        // The next accepted delta must still use 110 as its previous counter.
        _push(115);
        _assertRainfall(30, START_DAY, 30);
        _assertLastPush(115, uint64(START_TIME + 70));
    }

    function test_2000_tips_allowed() public {
        _push(100);
        vm.warp(START_TIME + 1);
        _push(2100);
        _assertRainfall(4000, START_DAY, 4000);
        _assertLastPush(2100, uint64(START_TIME + 1));

        // The limit applies independently to each push.
        vm.warp(START_TIME + 2);
        _push(4100);
        _assertRainfall(8000, START_DAY, 8000);
        _assertLastPush(4100, uint64(START_TIME + 2));
    }

    function test_2000_tips_allowed_across_wraparound() public {
        _push(65000);
        vm.warp(START_TIME + 1);
        _push(1464);
        _assertRainfall(4000, START_DAY, 4000);
        _assertLastPush(1464, uint64(START_TIME + 1));
    }

    function test_2001_tips_rejected_across_wraparound() public {
        _push(65000);
        vm.warp(START_TIME + 10);
        vm.expectRevert(abi.encodeWithSelector(TipBucket.Implausible.selector, uint16(65000), uint16(1465)));
        vm.prank(address(gaugeLogger));
        bucket.push(1465);

        _assertRainfall(0, START_DAY, 0);
        _assertLastPush(65000, uint64(START_TIME));
        _assertStatus(true, 10);
        _push(1464);
        _assertRainfall(4000, START_DAY, 4000);
    }

    function test_backward_step_is_implausible_modular_delta() public {
        _push(500);
        vm.warp(START_TIME + 5);
        vm.expectRevert(abi.encodeWithSelector(TipBucket.Implausible.selector, uint16(500), uint16(499)));
        vm.prank(address(gaugeLogger));
        bucket.push(499);
        _assertLastPush(500, uint64(START_TIME));
        _assertRainfall(0, START_DAY, 0);
        _assertStatus(true, 5);
    }

    function test_day_buckets_split_at_midnight() public {
        uint256 midnight = (uint256(START_DAY) + 1) * 86400;
        vm.warp(midnight - 2);
        _push(100);
        vm.warp(midnight - 1);
        _push(105);
        _assertRainfall(10, START_DAY, 10);
        assertEq(bucket.dayTenthsMm(START_DAY + 1), 0);

        vm.warp(midnight);
        vm.expectEmit(true, false, false, true, address(bucket));
        emit ObservationRecorded(START_DAY + 1, 112, 7, uint64(midnight));
        _push(112);

        _assertRainfall(24, START_DAY + 1, 14);
        assertEq(bucket.dayTenthsMm(START_DAY), 10);
        _assertLastPush(112, uint64(midnight));

        vm.warp(midnight + 1);
        _push(115);
        _assertRainfall(30, START_DAY + 1, 20);
        assertEq(bucket.dayTenthsMm(START_DAY), 10);
        assertEq(bucket.dayTenthsMm(START_DAY + 2), 0);
    }

    function test_gap_credits_entire_delta_to_receipt_day() public {
        _push(65530);
        vm.warp(START_TIME + 3 days);
        _assertStatus(false, uint64(3 days));
        _push(4);
        _assertRainfall(20, START_DAY + 3, 20);
        assertEq(bucket.dayTenthsMm(START_DAY), 0);
        assertEq(bucket.dayTenthsMm(START_DAY + 1), 0);
        assertEq(bucket.dayTenthsMm(START_DAY + 2), 0);
        _assertStatus(true, 0);
    }

    function test_rejected_push_preserves_history_and_silence() public {
        _push(90);
        _push(100);
        vm.warp(START_TIME + 1 days);

        vm.expectRevert(abi.encodeWithSelector(TipBucket.Implausible.selector, uint16(100), uint16(2101)));
        vm.prank(address(gaugeLogger));
        bucket.push(2101);

        _assertRainfall(20, START_DAY, 20);
        assertEq(bucket.dayTenthsMm(START_DAY + 1), 0);
        _assertLastPush(100, uint64(START_TIME));
        _assertStatus(false, uint64(1 days));
        vm.expectRevert(abi.encodeWithSelector(TipBucket.GaugeSilent.selector, uint64(1 days)));
        bucket.requireLive();

        _push(103);
        _assertRainfall(26, START_DAY + 1, 6);
        assertEq(bucket.dayTenthsMm(START_DAY), 20);
        _assertStatus(true, 0);
    }

    function test_status_live_then_silent() public {
        _push(42);
        _assertStatus(true, 0);
        bucket.requireLive();

        vm.warp(START_TIME + uint256(STALE_AFTER) - 1);
        _assertStatus(true, uint64(STALE_AFTER) - 1);
        bucket.requireLive();

        vm.warp(START_TIME + uint256(STALE_AFTER));
        _assertStatus(true, uint64(STALE_AFTER));
        bucket.requireLive();

        vm.warp(START_TIME + uint256(STALE_AFTER) + 1);
        _assertStatus(false, uint64(STALE_AFTER) + 1);
        _assertLastPush(42, uint64(START_TIME));

        _push(45);
        _assertStatus(true, 0);
        bucket.requireLive();
        _assertRainfall(6, START_DAY, 6);
    }

    function test_require_live_reports_age() public {
        _push(10);
        vm.warp(START_TIME + 100);
        _push(15);
        bucket.requireLive();

        uint64 elapsed = uint64(STALE_AFTER) + 37;
        vm.warp(START_TIME + 100 + uint256(elapsed));
        _assertStatus(false, elapsed);
        vm.expectRevert(abi.encodeWithSelector(TipBucket.GaugeSilent.selector, elapsed));
        bucket.requireLive();

        // Historical rainfall remains readable during an outage.
        _assertRainfall(10, START_DAY, 10);
        _assertLastPush(15, uint64(START_TIME + 100));

        vm.warp(START_TIME + 100 + uint256(elapsed) + 60);
        vm.expectRevert(abi.encodeWithSelector(TipBucket.GaugeSilent.selector, elapsed + 60));
        bucket.requireLive();
    }

    function test_zero_stale_after_requires_same_timestamp() public {
        bucket = new TipBucket(address(gaugeLogger), 0);
        _assertStatus(false, 0);
        _push(123);
        _assertStatus(true, 0);
        bucket.requireLive();

        vm.warp(START_TIME + 1);
        _assertStatus(false, 1);
        vm.expectRevert(abi.encodeWithSelector(TipBucket.GaugeSilent.selector, uint64(1)));
        bucket.requireLive();

        _push(124);
        _assertStatus(true, 0);
        bucket.requireLive();
        _assertRainfall(2, START_DAY, 2);
    }

    function test_age_preserves_values_above_uint32() public {
        bucket = new TipBucket(address(gaugeLogger), type(uint32).max);
        _push(123);
        uint64 maxAge = uint64(type(uint32).max);
        vm.warp(START_TIME + uint256(maxAge));
        _assertStatus(true, maxAge);
        bucket.requireLive();

        vm.warp(START_TIME + uint256(maxAge) + 1);
        _assertStatus(false, maxAge + 1);
        vm.expectRevert(abi.encodeWithSelector(TipBucket.GaugeSilent.selector, maxAge + 1));
        bucket.requireLive();
    }

    function test_not_logger() public {
        vm.expectRevert(TipBucket.NotLogger.selector);
        vm.prank(outsider);
        bucket.push(500);

        _assertLastPush(0, 0);
        _assertStatus(false, 0);
        _assertRainfall(0, START_DAY, 0);

        _push(100);
        _push(105);
        vm.warp(START_TIME + 100);
        vm.expectRevert(TipBucket.NotLogger.selector);
        vm.prank(outsider);
        bucket.push(106);

        _assertLastPush(105, uint64(START_TIME));
        _assertStatus(true, 100);
        _assertRainfall(10, START_DAY, 10);

        _push(107);
        _assertRainfall(14, START_DAY, 14);
    }

    function test_deployer_has_no_implicit_writer_privilege() public {
        vm.expectRevert(TipBucket.NotLogger.selector);
        vm.prank(address(this));
        bucket.push(12);
        _assertStatus(false, 0);
        _assertLastPush(0, 0);
    }

    function test_authorization_checked_before_delta_validation() public {
        _push(100);
        vm.expectRevert(TipBucket.NotLogger.selector);
        vm.prank(outsider);
        bucket.push(5000);
        _assertLastPush(100, uint64(START_TIME));
        _assertRainfall(0, START_DAY, 0);
    }

    function test_zero_logger_rejects_real_callers() public {
        bucket = new TipBucket(address(0), STALE_AFTER);
        assertEq(bucket.logger(), address(0));
        vm.expectRevert(TipBucket.NotLogger.selector);
        vm.prank(address(gaugeLogger));
        bucket.push(42);
        _assertStatus(false, 0);
        _assertLastPush(0, 0);
        _assertRainfall(0, START_DAY, 0);
    }

    function test_accumulation_exceeds_counter_width() public {
        _push(0);
        for (uint256 i = 1; i <= 34; ++i) {
            vm.warp(START_TIME + i);
            _push(uint16((i * 2000) % 65536));
            _assertRainfall(i * 4000, START_DAY, i * 4000);
        }
        _assertLastPush(2464, uint64(START_TIME + 34));
        _assertRainfall(136000, START_DAY, 136000);
    }

    function testFuzz_valid_modular_delta(uint16 previous, uint16 rawTips) public {
        uint256 tips = bound(uint256(rawTips), 0, 2000);
        uint16 counter = uint16((uint256(previous) + tips) % 65536);
        _push(previous);
        vm.warp(START_TIME + 17);
        _push(counter);

        _assertRainfall(tips * 2, START_DAY, tips * 2);
        _assertLastPush(counter, uint64(START_TIME + 17));
        _assertStatus(true, 0);
    }

    function testFuzz_implausible_modular_delta(uint16 previous, uint16 rawTips) public {
        uint256 rawDelta = bound(uint256(rawTips), 2001, 65535);
        uint16 counter = uint16((uint256(previous) + rawDelta) % 65536);
        _push(previous);
        vm.warp(START_TIME + 25);

        vm.expectRevert(abi.encodeWithSelector(TipBucket.Implausible.selector, previous, counter));
        vm.prank(address(gaugeLogger));
        bucket.push(counter);

        _assertRainfall(0, START_DAY, 0);
        _assertLastPush(previous, uint64(START_TIME));
        _assertStatus(true, 25);

        uint16 nextCounter = uint16((uint256(previous) + 1) % 65536);
        _push(nextCounter);
        _assertRainfall(2, START_DAY, 2);
        _assertLastPush(nextCounter, uint64(START_TIME + 25));
    }

    function testFuzz_freshness_window(uint32 window, uint32 elapsed) public {
        bucket = new TipBucket(address(gaugeLogger), window);
        _push(777);
        vm.warp(START_TIME + uint256(elapsed));
        bool expectedLive = elapsed <= window;
        _assertStatus(expectedLive, uint64(elapsed));
        if (!expectedLive) {
            vm.expectRevert(abi.encodeWithSelector(TipBucket.GaugeSilent.selector, uint64(elapsed)));
        }
        bucket.requireLive();
        _assertLastPush(777, uint64(START_TIME));
    }
}