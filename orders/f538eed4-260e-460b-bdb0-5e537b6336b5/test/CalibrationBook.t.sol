// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import {CalibrationBook} from "../src/CalibrationBook.sol";

contract CalibrationBookTest is Test {
    CalibrationBook internal book;
    address internal outsider;

    bytes8 internal constant TAG = bytes8("TEMP01");
    bytes8 internal constant OTHER_TAG = bytes8("BARO02");
    uint64 internal constant START = 1_700_000_000;

    function setUp() public {
        vm.warp(START);
        outsider = makeAddr("outsider");
        book = new CalibrationBook();
        book.registerInstrument(TAG, 0);
    }

    function _assertRecord(
        bytes8 tag,
        uint8 expectedKind,
        int16 expectedOffset,
        uint64 expectedTimestamp,
        uint32 expectedChecks,
        bool expectedRetired
    ) internal view {
        (
            uint8 kind,
            int16 lastOffset,
            uint64 lastChecked,
            uint32 checks,
            bool retired
        ) = book.instrumentOf(tag);

        assertEq(uint256(kind), uint256(expectedKind), "Incorrect kind");
        assertEq(int256(lastOffset), int256(expectedOffset), "Incorrect offset");
        assertEq(uint256(lastChecked), uint256(expectedTimestamp), "Incorrect timestamp");
        assertEq(uint256(checks), uint256(expectedChecks), "Incorrect check count");
        assertEq(retired, expectedRetired, "Incorrect retirement status");
    }

    function _expectBadTag(bytes8 tag) internal {
        vm.expectRevert(CalibrationBook.BadTag.selector);
        book.registerInstrument(tag, 0);
    }

    function _expectBadOffset(int16 offsetTenths) internal {
        vm.expectRevert(CalibrationBook.OffsetTooLarge.selector);
        book.calibrate(TAG, offsetTenths);
    }

    function test_register_and_read() public {
        assertEq(book.inspector(), address(this));
        _assertRecord(TAG, 0, 0, 0, 0, false);

        vm.expectEmit(true, false, false, true, address(book));
        emit CalibrationBook.Registered(OTHER_TAG, 1);
        book.registerInstrument(OTHER_TAG, 1);

        _assertRecord(OTHER_TAG, 1, 0, 0, 0, false);
        _assertRecord(TAG, 0, 0, 0, 0, false);
    }

    function test_all_instrument_kinds() public {
        book.registerInstrument(OTHER_TAG, 1);
        book.registerInstrument(bytes8("RAIN03"), 2);
        book.registerInstrument(bytes8("WIND04"), 3);

        _assertRecord(TAG, 0, 0, 0, 0, false);
        _assertRecord(OTHER_TAG, 1, 0, 0, 0, false);
        _assertRecord(bytes8("RAIN03"), 2, 0, 0, 0, false);
        _assertRecord(bytes8("WIND04"), 3, 0, 0, 0, false);
    }

    function test_valid_tag_boundaries() public {
        bytes8 shortest = hex"4131000000000000";
        bytes8 longest = bytes8("AZ09XY12");
        bytes8 digits = bytes8("09");
        bytes8 letters = bytes8("AZ");

        book.registerInstrument(shortest, 0);
        book.registerInstrument(longest, 1);
        book.registerInstrument(digits, 2);
        book.registerInstrument(letters, 3);

        _assertRecord(bytes8("A1"), 0, 0, 0, 0, false);
        _assertRecord(longest, 1, 0, 0, 0, false);
        _assertRecord(digits, 2, 0, 0, 0, false);
        _assertRecord(letters, 3, 0, 0, 0, false);
    }

    function test_lowercase_tag_rejected() public {
        _expectBadTag(bytes8("temp01"));
        _expectBadTag(bytes8("TEmp01"));
        _expectBadTag(bytes8("ABCDEFGz"));
    }

    function test_gap_in_tag_rejected() public {
        _expectBadTag(hex"4100420000000000");
        _expectBadTag(hex"4142000043000000");
        _expectBadTag(hex"4142434445460047");
    }

    function test_single_letter_tag_rejected() public {
        _expectBadTag(bytes8("A"));
    }

    function test_single_digit_tag_rejected() public {
        _expectBadTag(bytes8("7"));
    }

    function test_empty_tag_rejected() public {
        _expectBadTag(bytes8(0));
    }

    function test_leading_padding_rejected() public {
        _expectBadTag(hex"0041420000000000");
        _expectBadTag(hex"0000000000004131");
    }

    function test_non_alphanumeric_tags_rejected() public {
        _expectBadTag(bytes8("A B"));
        _expectBadTag(bytes8("A-B"));
        _expectBadTag(bytes8("A_B"));
        _expectBadTag(bytes8("A/"));
        _expectBadTag(bytes8("A:"));
        _expectBadTag(bytes8("A@"));
        _expectBadTag(bytes8("A["));
        _expectBadTag(hex"4142ff0000000000");
        _expectBadTag(hex"4142c3a900000000");
    }

    function test_bad_kind() public {
        vm.expectRevert(CalibrationBook.BadKind.selector);
        book.registerInstrument(OTHER_TAG, 4);

        vm.expectRevert(CalibrationBook.BadKind.selector);
        book.registerInstrument(OTHER_TAG, type(uint8).max);

        book.registerInstrument(OTHER_TAG, 3);
        _assertRecord(OTHER_TAG, 3, 0, 0, 0, false);
    }

    function test_tag_taken() public {
        book.registerInstrument(OTHER_TAG, 1);
        book.calibrate(OTHER_TAG, -23);

        vm.expectRevert(CalibrationBook.TagTaken.selector);
        book.registerInstrument(OTHER_TAG, 1);

        vm.expectRevert(CalibrationBook.TagTaken.selector);
        book.registerInstrument(OTHER_TAG, 3);

        _assertRecord(OTHER_TAG, 1, -23, START, 1, false);
    }

    function test_kind_zero_tag_cannot_be_registered_twice() public {
        vm.expectRevert(CalibrationBook.TagTaken.selector);
        book.registerInstrument(TAG, 0);

        _assertRecord(TAG, 0, 0, 0, 0, false);
    }

    function test_calibrate_stores_offset() public {
        vm.expectEmit(true, false, false, true, address(book));
        emit CalibrationBook.Calibrated(TAG, -37);
        book.calibrate(TAG, -37);

        _assertRecord(TAG, 0, -37, START, 1, false);

        vm.warp(uint256(START) + 3 hours);
        vm.expectEmit(true, false, false, true, address(book));
        emit CalibrationBook.Calibrated(TAG, 42);
        book.calibrate(TAG, 42);

        _assertRecord(TAG, 0, 42, START + 3 hours, 2, false);
    }

    function test_repeated_checks_in_same_block_increment_count() public {
        book.calibrate(TAG, 12);
        book.calibrate(TAG, 12);
        book.calibrate(TAG, 0);

        _assertRecord(TAG, 0, 0, START, 3, false);
        assertFalse(book.isDue(TAG, 0));
    }

    function test_offset_bounds_inclusive() public {
        book.calibrate(TAG, -500);
        _assertRecord(TAG, 0, -500, START, 1, false);

        vm.warp(uint256(START) + 1);
        book.calibrate(TAG, 500);
        _assertRecord(TAG, 0, 500, START + 1, 2, false);
    }

    function test_offsets_outside_bounds_rejected() public {
        book.calibrate(TAG, -18);
        vm.warp(uint256(START) + 1 days);

        _expectBadOffset(-501);
        _expectBadOffset(501);
        _expectBadOffset(type(int16).min);
        _expectBadOffset(type(int16).max);

        _assertRecord(TAG, 0, -18, START, 1, false);
    }

    function test_invalid_first_calibration_preserves_initial_record() public {
        _expectBadOffset(501);
        _assertRecord(TAG, 0, 0, 0, 0, false);
        assertTrue(book.isDue(TAG, type(uint64).max));
    }

    function test_unknown_instrument_cannot_be_calibrated() public {
        vm.expectRevert(CalibrationBook.UnknownInstrument.selector);
        book.calibrate(OTHER_TAG, 10);
    }

    function test_unknown_instrument_cannot_be_retired() public {
        vm.expectRevert(CalibrationBook.UnknownInstrument.selector);
        book.retire(OTHER_TAG);
    }

    function test_unknown_instrument_reads_revert() public {
        vm.expectRevert(CalibrationBook.UnknownInstrument.selector);
        book.instrumentOf(OTHER_TAG);

        vm.expectRevert(CalibrationBook.UnknownInstrument.selector);
        book.isDue(OTHER_TAG, 1 days);

        vm.expectRevert(CalibrationBook.UnknownInstrument.selector);
        book.corrected(OTHER_TAG, 100);
    }

    function test_retired_cannot_calibrate() public {
        book.calibrate(TAG, -35);
        vm.warp(uint256(START) + 1 hours);

        vm.expectEmit(true, false, false, true, address(book));
        emit CalibrationBook.RetiredInstrument(TAG);
        book.retire(TAG);

        _assertRecord(TAG, 0, -35, START, 1, true);

        vm.warp(uint256(START) + 2 hours);
        vm.expectRevert(CalibrationBook.Retired.selector);
        book.calibrate(TAG, 14);

        _assertRecord(TAG, 0, -35, START, 1, true);
        assertEq(book.corrected(TAG, 100), int256(135));
        assertFalse(book.isDue(TAG, 2 hours));
        assertTrue(book.isDue(TAG, 1 hours));
    }

    function test_retire_before_first_check() public {
        book.retire(TAG);
        _assertRecord(TAG, 0, 0, 0, 0, true);
        assertTrue(book.isDue(TAG, type(uint64).max));
        assertEq(book.corrected(TAG, -123), int256(-123));

        vm.expectRevert(CalibrationBook.Retired.selector);
        book.calibrate(TAG, 0);
    }

    function test_retire_twice_rejected() public {
        book.retire(TAG);

        vm.expectRevert(CalibrationBook.Retired.selector);
        book.retire(TAG);

        _assertRecord(TAG, 0, 0, 0, 0, true);
    }

    function test_retired_tag_cannot_be_reused() public {
        book.calibrate(TAG, 20);
        book.retire(TAG);

        vm.expectRevert(CalibrationBook.TagTaken.selector);
        book.registerInstrument(TAG, 2);

        _assertRecord(TAG, 0, 20, START, 1, true);
    }

    function test_due_when_never_checked() public view {
        assertTrue(book.isDue(TAG, 0));
        assertTrue(book.isDue(TAG, 1 days));
        assertTrue(book.isDue(TAG, type(uint64).max));
    }

    function test_due_after_max_age() public {
        uint64 maxAge = 1 days;
        book.calibrate(TAG, 7);
        assertFalse(book.isDue(TAG, maxAge));

        vm.warp(uint256(START) + maxAge - 1);
        assertFalse(book.isDue(TAG, maxAge));

        vm.warp(uint256(START) + maxAge);
        assertFalse(book.isDue(TAG, maxAge), "Equality must remain current");

        vm.warp(uint256(START) + maxAge + 1);
        assertTrue(book.isDue(TAG, maxAge));
    }

    function test_zero_max_age() public {
        book.calibrate(TAG, 0);
        assertFalse(book.isDue(TAG, 0));

        vm.warp(uint256(START) + 1);
        assertTrue(book.isDue(TAG, 0));
    }

    function test_maximum_age_uses_widened_arithmetic() public {
        book.calibrate(TAG, 1);
        uint64 maxAge = type(uint64).max;
        uint256 deadline = uint256(START) + uint256(maxAge);

        assertFalse(book.isDue(TAG, maxAge));
        vm.warp(deadline);
        assertFalse(book.isDue(TAG, maxAge));
        vm.warp(deadline + 1);
        assertTrue(book.isDue(TAG, maxAge));
    }

    function test_recalibration_resets_due_time() public {
        book.calibrate(TAG, 5);
        vm.warp(uint256(START) + 2 days);
        assertTrue(book.isDue(TAG, 1 days));

        book.calibrate(TAG, -5);
        assertFalse(book.isDue(TAG, 1 days));
        _assertRecord(TAG, 0, -5, START + 2 days, 2, false);

        vm.warp(uint256(START) + 3 days);
        assertFalse(book.isDue(TAG, 1 days));
        vm.warp(uint256(START) + 3 days + 1);
        assertTrue(book.isDue(TAG, 1 days));
    }

    function test_check_at_timestamp_zero_counts_as_checked() public {
        vm.warp(0);
        book.calibrate(TAG, 0);
        _assertRecord(TAG, 0, 0, 0, 1, false);
        assertFalse(book.isDue(TAG, 0));

        vm.warp(1);
        assertTrue(book.isDue(TAG, 0));
    }

    function test_corrected_subtracts_offset() public {
        assertEq(book.corrected(TAG, 215), int256(215));

        book.calibrate(TAG, 15);
        assertEq(book.corrected(TAG, 215), int256(200));
        assertEq(book.corrected(TAG, -20), int256(-35));
        assertEq(book.corrected(TAG, 0), int256(-15));

        book.calibrate(TAG, -15);
        assertEq(book.corrected(TAG, 215), int256(230));
        assertEq(book.corrected(TAG, -20), int256(-5));
        assertEq(book.corrected(TAG, 0), int256(15));

        book.calibrate(TAG, 0);
        assertEq(book.corrected(TAG, -100), int256(-100));
    }

    function test_corrected_widens_extreme_readings() public {
        book.calibrate(TAG, -500);
        assertEq(
            book.corrected(TAG, type(int32).max),
            int256(type(int32).max) + 500
        );

        book.calibrate(TAG, 500);
        assertEq(
            book.corrected(TAG, type(int32).min),
            int256(type(int32).min) - 500
        );
    }

    function test_only_inspector() public {
        assertEq(book.inspector(), address(this));

        vm.startPrank(outsider);
        vm.expectRevert(CalibrationBook.NotInspector.selector);
        book.registerInstrument(OTHER_TAG, 1);

        vm.expectRevert(CalibrationBook.NotInspector.selector);
        book.calibrate(TAG, 25);

        vm.expectRevert(CalibrationBook.NotInspector.selector);
        book.retire(TAG);
        vm.stopPrank();

        _assertRecord(TAG, 0, 0, 0, 0, false);
        vm.expectRevert(CalibrationBook.UnknownInstrument.selector);
        book.instrumentOf(OTHER_TAG);

        book.registerInstrument(OTHER_TAG, 1);
        book.calibrate(TAG, 25);
        book.retire(TAG);
        _assertRecord(TAG, 0, 25, START, 1, true);
    }

    function test_deployer_is_inspector() public {
        vm.prank(outsider);
        CalibrationBook anotherBook = new CalibrationBook();
        assertEq(anotherBook.inspector(), outsider);

        vm.expectRevert(CalibrationBook.NotInspector.selector);
        anotherBook.registerInstrument(TAG, 0);

        vm.prank(outsider);
        anotherBook.registerInstrument(TAG, 0);
        assertTrue(anotherBook.isDue(TAG, 1 days));
    }

    function test_reads_are_public() public {
        book.calibrate(TAG, 11);

        vm.startPrank(outsider);
        assertEq(book.inspector(), address(this));
        _assertRecord(TAG, 0, 11, START, 1, false);
        assertFalse(book.isDue(TAG, 1 days));
        assertEq(book.corrected(TAG, 100), int256(89));
        vm.stopPrank();
    }

    function test_instruments_have_independent_records() public {
        book.registerInstrument(OTHER_TAG, 1);
        book.calibrate(TAG, 30);
        _assertRecord(OTHER_TAG, 1, 0, 0, 0, false);
        assertTrue(book.isDue(OTHER_TAG, 1 days));

        vm.warp(uint256(START) + 2 days);
        book.calibrate(OTHER_TAG, -40);
        assertTrue(book.isDue(TAG, 1 days));
        assertFalse(book.isDue(OTHER_TAG, 1 days));
        assertEq(book.corrected(TAG, 100), int256(70));
        assertEq(book.corrected(OTHER_TAG, 100), int256(140));

        book.retire(TAG);
        vm.warp(uint256(START) + 3 days);
        book.calibrate(OTHER_TAG, 8);

        _assertRecord(TAG, 0, 30, START, 1, true);
        _assertRecord(OTHER_TAG, 1, 8, START + 3 days, 2, false);
    }

    function testFuzz_valid_offsets_and_correction(int32 rawTenths, int16 candidate) public {
        int16 offsetTenths = int16(bound(int256(candidate), -500, 500));
        book.calibrate(TAG, offsetTenths);

        _assertRecord(TAG, 0, offsetTenths, START, 1, false);
        assertEq(
            book.corrected(TAG, rawTenths),
            int256(rawTenths) - int256(offsetTenths)
        );
    }

    function testFuzz_invalid_offsets_revert(int16 offsetTenths) public {
        vm.assume(offsetTenths < -500 || offsetTenths > 500);
        _expectBadOffset(offsetTenths);
        _assertRecord(TAG, 0, 0, 0, 0, false);
    }

    function testFuzz_invalid_kinds_revert(uint8 kind) public {
        vm.assume(kind > 3);
        vm.expectRevert(CalibrationBook.BadKind.selector);
        book.registerInstrument(OTHER_TAG, kind);
    }

    function testFuzz_due_boundary(uint64 maxAge) public {
        book.calibrate(TAG, 0);
        uint256 deadline = uint256(START) + uint256(maxAge);

        vm.warp(deadline);
        assertFalse(book.isDue(TAG, maxAge));

        vm.warp(deadline + 1);
        assertTrue(book.isDue(TAG, maxAge));
    }

    function testFuzz_valid_tag_lengths(uint8 lengthSeed, uint256 entropy) public {
        uint256 length = bound(uint256(lengthSeed), 2, 8);
        bytes memory alphabet = bytes("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789");
        bytes memory encoded = new bytes(8);

        for (uint256 i = 0; i < length; ++i) {
            encoded[i] = alphabet[(entropy >> (i * 8)) % alphabet.length];
        }

        bytes8 tag = bytes8(encoded);
        vm.assume(tag != TAG);
        book.registerInstrument(tag, 3);
        _assertRecord(tag, 3, 0, 0, 0, false);
    }

    function testFuzz_invalid_character_rejected(uint8 character) public {
        bool uppercase = character >= 0x41 && character <= 0x5A;
        bool digit = character >= 0x30 && character <= 0x39;
        vm.assume(!uppercase && !digit);

        bytes memory encoded = bytes("ABCDEFGH");
        encoded[3] = bytes1(character);
        _expectBadTag(bytes8(encoded));
    }
}
