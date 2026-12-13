// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import {CodeBook} from "../src/CodeBook.sol";

contract CodeBookTest is Test {
    CodeBook internal book;
    address internal outsider;

    bytes5 internal constant ALPHA = "ALPHA";
    bytes5 internal constant BRAVO = "BRAVO";
    bytes5 internal constant DELTA = "DELTA";
    bytes5 internal constant ZEBRA = "ZEBRA";
    bytes5 internal constant EAGLE = "EAGLE";
    bytes5 internal constant GHOST = "GHOST";

    uint64 internal constant START = 1_700_000_000;

    event Defined(bytes5 indexed code, string phrase);
    event RetiredCode(bytes5 indexed code);

    function setUp() public {
        vm.warp(START);
        book = new CodeBook();
        outsider = makeAddr("outsider");
    }

    function _asciiPhrase(uint256 length) internal pure returns (string memory) {
        bytes memory buffer = new bytes(length);
        for (uint256 i; i < length; ++i) {
            buffer[i] = 0x41;
        }
        return string(buffer);
    }

    function _assertEntry(
        bytes5 code,
        string memory expectedPhrase,
        bool expectedRetired,
        uint64 expectedTimestamp
    ) internal view {
        (string memory phrase, bool retired, uint64 definedAt) = book.phraseOf(code);
        assertEq(phrase, expectedPhrase);
        assertEq(retired, expectedRetired);
        assertEq(uint256(definedAt), uint256(expectedTimestamp));
    }

    function _assertCode(bytes5 actual, bytes5 expected) internal pure {
        assertEq(bytes32(actual), bytes32(expected));
    }

    function _single(bytes5 code) internal pure returns (bytes5[] memory codes) {
        codes = new bytes5[](1);
        codes[0] = code;
    }

    // Exercise the requested ABI selector directly without using the reserved identifier.
    function _defineOn(CodeBook target, bytes5 code, string memory phrase) internal {
        (bool ok, bytes memory result) = address(target).call(
            abi.encodeWithSignature("define(bytes5,string)", code, phrase)
        );
        if (!ok) {
            assembly ("memory-safe") {
                revert(add(result, 32), mload(result))
            }
        }
    }

    function _define(bytes5 code, string memory phrase) internal {
        _defineOn(book, code, phrase);
    }

    function _expectBadCode(bytes5 code) internal {
        vm.expectRevert(CodeBook.BadCode.selector);
        _define(code, "Valid phrase");
    }

    function test_define_and_read() public {
        assertEq(book.compiler(), address(this));
        assertEq(book.liveCount(), 0);
        assertEq(book.codesSince(0).length, 0);

        vm.expectEmit(true, false, false, true, address(book));
        emit Defined(ALPHA, "Send supplies immediately");
        _define(ALPHA, "Send supplies immediately");

        _assertEntry(ALPHA, "Send supplies immediately", false, START);
        assertEq(book.liveCount(), 1);

        bytes5[] memory history = book.codesSince(START);
        assertEq(history.length, 1);
        _assertCode(history[0], ALPHA);
    }

    function test_lowercase_code_rejected() public {
        _expectBadCode("aLPHA");
        _expectBadCode("AlPHA");
        _expectBadCode("ALpHA");
        _expectBadCode("ALPhA");
        _expectBadCode("ALPHa");
        _expectBadCode("alpha");
        assertEq(book.liveCount(), 0);
        assertEq(book.codesSince(0).length, 0);
    }

    function test_digit_in_code_rejected() public {
        _expectBadCode("0LPHA");
        _expectBadCode("A1PHA");
        _expectBadCode("AL2HA");
        _expectBadCode("ALP3A");
        _expectBadCode("ALPH9");
        assertEq(book.liveCount(), 0);
        assertEq(book.codesSince(0).length, 0);
    }

    function test_phrase_length_bounds() public {
        string memory maximum = _asciiPhrase(64);
        string memory oversized = _asciiPhrase(65);
        assertEq(bytes(maximum).length, 64);
        assertEq(bytes(oversized).length, 65);

        vm.expectRevert(CodeBook.BadPhrase.selector);
        _define(ALPHA, "");

        _define(ALPHA, "A");
        _assertEntry(ALPHA, "A", false, START);

        _define(BRAVO, maximum);
        _assertEntry(BRAVO, maximum, false, START);

        vm.expectRevert(CodeBook.BadPhrase.selector);
        _define(DELTA, oversized);

        _assertEntry(DELTA, "", false, 0);
        assertEq(book.liveCount(), 2);
        assertEq(book.codesSince(0).length, 2);

        _define(DELTA, "Valid replacement");
        _assertEntry(DELTA, "Valid replacement", false, START);
        assertEq(book.liveCount(), 3);
    }

    function test_taken_code_reverts() public {
        _define(ALPHA, "Original phrase");
        vm.warp(uint256(START) + 1 days);

        vm.expectRevert(CodeBook.Taken.selector);
        _define(ALPHA, "Replacement phrase");

        vm.expectRevert(CodeBook.Taken.selector);
        _define(ALPHA, "Original phrase");

        _assertEntry(ALPHA, "Original phrase", false, START);
        assertEq(book.liveCount(), 1);
        assertEq(book.codesSince(0).length, 1);
        assertEq(book.codesSince(START + 1).length, 0);
    }

    function test_retire_then_define_reverts() public {
        _define(ALPHA, "Original phrase");
        vm.warp(uint256(START) + 1 days);

        vm.expectEmit(true, false, false, false, address(book));
        emit RetiredCode(ALPHA);
        book.retire(ALPHA);

        assertEq(book.liveCount(), 0);
        _assertEntry(ALPHA, "Original phrase", true, START);

        vm.warp(uint256(START) + 2 days);
        vm.expectRevert(CodeBook.Taken.selector);
        _define(ALPHA, "New phrase");

        _assertEntry(ALPHA, "Original phrase", true, START);
        assertEq(book.liveCount(), 0);
        bytes5[] memory history = book.codesSince(0);
        assertEq(history.length, 1);
        _assertCode(history[0], ALPHA);

        bytes5[] memory codes = _single(ALPHA);
        vm.expectRevert(abi.encodeWithSelector(CodeBook.Retired.selector, ALPHA));
        book.expand(codes);
    }

    function test_expand_joins_with_spaces() public {
        _define(ALPHA, "Ship supplies");
        _define(BRAVO, "before dawn");
        _define(DELTA, "to the harbor");

        bytes5[] memory codes = new bytes5[](3);
        codes[0] = ALPHA;
        codes[1] = DELTA;
        codes[2] = BRAVO;

        assertEq(book.expand(codes), "Ship supplies to the harbor before dawn");
        assertEq(book.liveCount(), 3);
        _assertEntry(ALPHA, "Ship supplies", false, START);
    }

    function test_expand_reports_first_unknown() public {
        _define(ALPHA, "Known phrase");
        _define(BRAVO, "Retired phrase");
        book.retire(BRAVO);

        bytes5[] memory codes = new bytes5[](4);
        codes[0] = ALPHA;
        codes[1] = GHOST;
        codes[2] = BRAVO;
        codes[3] = DELTA;

        vm.expectRevert(abi.encodeWithSelector(CodeBook.UnknownCode.selector, GHOST));
        book.expand(codes);

        codes[0] = DELTA;
        vm.expectRevert(abi.encodeWithSelector(CodeBook.UnknownCode.selector, DELTA));
        book.expand(codes);
    }

    function test_expand_reports_retired() public {
        _define(ALPHA, "Live phrase");
        _define(BRAVO, "First retired phrase");
        _define(DELTA, "Second retired phrase");
        book.retire(BRAVO);
        book.retire(DELTA);

        bytes5[] memory codes = new bytes5[](4);
        codes[0] = ALPHA;
        codes[1] = BRAVO;
        codes[2] = GHOST;
        codes[3] = DELTA;

        vm.expectRevert(abi.encodeWithSelector(CodeBook.Retired.selector, BRAVO));
        book.expand(codes);

        codes[0] = DELTA;
        vm.expectRevert(abi.encodeWithSelector(CodeBook.Retired.selector, DELTA));
        book.expand(codes);

        assertEq(book.liveCount(), 1);
        assertEq(book.expand(_single(ALPHA)), "Live phrase");
    }

    function test_expand_empty_list() public {
        bytes5[] memory codes = new bytes5[](0);
        assertEq(book.expand(codes), "");

        _define(ALPHA, "First phrase");
        _define(BRAVO, "Second phrase");
        book.retire(ALPHA);

        assertEq(book.expand(codes), "");
        assertEq(book.liveCount(), 1);
    }

    function test_only_compiler() public {
        assertEq(book.compiler(), address(this));
        assertTrue(outsider != book.compiler());

        vm.prank(outsider);
        vm.expectRevert(CodeBook.NotCompiler.selector);
        _define(ALPHA, "Unauthorized definition");

        _assertEntry(ALPHA, "", false, 0);
        assertEq(book.liveCount(), 0);
        assertEq(book.codesSince(0).length, 0);

        _define(ALPHA, "Authorized definition");

        vm.prank(outsider);
        vm.expectRevert(CodeBook.NotCompiler.selector);
        book.retire(ALPHA);

        _assertEntry(ALPHA, "Authorized definition", false, START);
        assertEq(book.liveCount(), 1);
        assertEq(book.compiler(), address(this));

        book.retire(ALPHA);
        _assertEntry(ALPHA, "Authorized definition", true, START);
        assertEq(book.liveCount(), 0);
    }

    function test_compiler_is_actual_deployer() public {
        address deployer = makeAddr("compiler");
        vm.prank(deployer);
        CodeBook deployed = new CodeBook();
        assertEq(deployed.compiler(), deployer);

        vm.expectRevert(CodeBook.NotCompiler.selector);
        _defineOn(deployed, ALPHA, "Unauthorized");

        vm.prank(deployer);
        _defineOn(deployed, ALPHA, "Authorized");
        assertEq(deployed.liveCount(), 1);

        vm.expectRevert(CodeBook.NotCompiler.selector);
        deployed.retire(ALPHA);

        vm.prank(deployer);
        deployed.retire(ALPHA);
        assertEq(deployed.liveCount(), 0);
    }

    function test_only_compiler_checked_before_validation() public {
        _define(ALPHA, "Original");

        vm.startPrank(outsider);
        vm.expectRevert(CodeBook.NotCompiler.selector);
        _define("aLPHA", "Invalid code");

        vm.expectRevert(CodeBook.NotCompiler.selector);
        _define(BRAVO, "");

        vm.expectRevert(CodeBook.NotCompiler.selector);
        _define(ALPHA, "Duplicate");

        vm.expectRevert(CodeBook.NotCompiler.selector);
        book.retire(GHOST);
        vm.stopPrank();

        _assertEntry(ALPHA, "Original", false, START);
        assertEq(book.liveCount(), 1);
    }

    function test_uppercase_ascii_boundaries_accepted() public {
        _define("AAAAA", "Lower boundary");
        _define("ZZZZZ", "Upper boundary");
        _define("AZAZA", "Mixed boundaries");

        _assertEntry("AAAAA", "Lower boundary", false, START);
        _assertEntry("ZZZZZ", "Upper boundary", false, START);
        _assertEntry("AZAZA", "Mixed boundaries", false, START);
        assertEq(book.liveCount(), 3);
    }

    function test_nonletter_code_bytes_rejected() public {
        _expectBadCode("@BCDE");
        _expectBadCode("ABCD[");
        _expectBadCode("AB CD");
        _expectBadCode("AB-CD");
        _expectBadCode(bytes5(0));
        _expectBadCode(hex"4142434400");
        _expectBadCode(hex"4142ff4344");
        _expectBadCode(hex"8042434445");
        assertEq(book.liveCount(), 0);
        assertEq(book.codesSince(0).length, 0);
    }

    function test_phrase_bounds_measure_utf8_bytes() public {
        string memory valid = string.concat(_asciiPhrase(62), unicode"é");
        string memory invalid = string.concat(_asciiPhrase(63), unicode"é");
        assertEq(bytes(valid).length, 64);
        assertEq(bytes(invalid).length, 65);

        _define(ALPHA, valid);
        _assertEntry(ALPHA, valid, false, START);
        assertEq(book.expand(_single(ALPHA)), valid);

        vm.expectRevert(CodeBook.BadPhrase.selector);
        _define(BRAVO, invalid);

        _assertEntry(BRAVO, "", false, 0);
        assertEq(book.liveCount(), 1);
    }

    function test_undefined_phrase_returns_default_values() public view {
        _assertEntry(GHOST, "", false, 0);
    }

    function test_expand_repeated_live_codes() public {
        _define(ALPHA, "Repeat");

        bytes5[] memory codes = new bytes5[](3);
        codes[0] = ALPHA;
        codes[1] = ALPHA;
        codes[2] = ALPHA;

        assertEq(book.expand(codes), "Repeat Repeat Repeat");
    }

    function test_codesSince_includes_retired() public {
        _define(ALPHA, "First");
        vm.warp(uint256(START) + 1 days);
        _define(BRAVO, "Second");
        book.retire(BRAVO);

        bytes5[] memory history = book.codesSince(START);
        assertEq(history.length, 2);
        _assertCode(history[0], ALPHA);
        _assertCode(history[1], BRAVO);
    }

    function test_retire_unknown_reverts() public {
        vm.expectRevert(abi.encodeWithSelector(CodeBook.UnknownCode.selector, GHOST));
        book.retire(GHOST);
        assertEq(book.liveCount(), 0);
        assertEq(book.codesSince(0).length, 0);
        _assertEntry(GHOST, "", false, 0);
    }

    function test_retire_twice_reverts() public {
        _define(ALPHA, "Original");
        _define(BRAVO, "Still live");
        book.retire(ALPHA);
        assertEq(book.liveCount(), 1);

        vm.expectRevert(CodeBook.AlreadyRetired.selector);
        book.retire(ALPHA);

        _assertEntry(ALPHA, "Original", true, START);
        _assertEntry(BRAVO, "Still live", false, START);
        assertEq(book.liveCount(), 1);
        assertEq(book.codesSince(0).length, 2);
    }

    function test_codesSince_inclusive_and_definition_order() public {
        _define(ZEBRA, "First");
        vm.warp(uint256(START) + 10);
        _define(DELTA, "Second");
        _define(ALPHA, "Third");
        vm.warp(uint256(START) + 20);
        _define(EAGLE, "Fourth");
        book.retire(DELTA);

        bytes5[] memory allCodes = book.codesSince(0);
        assertEq(allCodes.length, 4);
        _assertCode(allCodes[0], ZEBRA);
        _assertCode(allCodes[1], DELTA);
        _assertCode(allCodes[2], ALPHA);
        _assertCode(allCodes[3], EAGLE);

        bytes5[] memory matching = book.codesSince(START + 10);
        assertEq(matching.length, 3);
        _assertCode(matching[0], DELTA);
        _assertCode(matching[1], ALPHA);
        _assertCode(matching[2], EAGLE);

        bytes5[] memory later = book.codesSince(START + 11);
        assertEq(later.length, 1);
        _assertCode(later[0], EAGLE);
        assertEq(book.codesSince(START + 20).length, 1);
        assertEq(book.codesSince(START + 21).length, 0);
        assertEq(book.codesSince(type(uint64).max).length, 0);
        assertEq(book.liveCount(), 3);
    }

    function test_zero_timestamp_definition_is_permanent() public {
        vm.warp(0);
        _define(ALPHA, "At genesis");
        _assertEntry(ALPHA, "At genesis", false, 0);
        assertEq(book.liveCount(), 1);
        assertEq(book.codesSince(0).length, 1);
        assertEq(book.codesSince(1).length, 0);

        vm.expectRevert(CodeBook.Taken.selector);
        _define(ALPHA, "Replacement");

        book.retire(ALPHA);
        _assertEntry(ALPHA, "At genesis", true, 0);
        assertEq(book.liveCount(), 0);

        vm.expectRevert(CodeBook.Taken.selector);
        _define(ALPHA, "Replacement");
    }

    function test_expand_preserves_phrase_whitespace() public {
        _define(ALPHA, "  Leading");
        _define(BRAVO, "trailing  ");
        bytes5[] memory codes = new bytes5[](2);
        codes[0] = ALPHA;
        codes[1] = BRAVO;
        assertEq(book.expand(codes), "  Leading trailing  ");
        assertEq(book.expand(_single(BRAVO)), "trailing  ");
    }

    function test_read_functions_are_public() public {
        _define(ALPHA, "Public phrase");
        vm.startPrank(outsider);
        assertEq(book.compiler(), address(this));
        assertEq(book.liveCount(), 1);
        _assertEntry(ALPHA, "Public phrase", false, START);
        assertEq(book.expand(_single(ALPHA)), "Public phrase");
        bytes5[] memory history = book.codesSince(START);
        assertEq(history.length, 1);
        _assertCode(history[0], ALPHA);
        vm.stopPrank();
    }

    function test_define_selector_returns_empty_data() public {
        bytes memory input = abi.encodeWithSignature(
            "define(bytes5,string)", ALPHA, "Exact ABI"
        );
        (bool ok, bytes memory result) = address(book).call(input);
        assertTrue(ok);
        assertEq(result.length, 0);
        _assertEntry(ALPHA, "Exact ABI", false, START);
        assertEq(book.liveCount(), 1);
    }

    function test_solidity_alias_shares_definition_state() public {
        vm.expectEmit(true, false, false, true, address(book));
        emit Defined(ALPHA, "Typed call");
        book.defineCode(ALPHA, "Typed call");
        _assertEntry(ALPHA, "Typed call", false, START);

        vm.expectRevert(CodeBook.Taken.selector);
        _define(ALPHA, "Duplicate");

        _define(BRAVO, "ABI call");
        vm.expectRevert(CodeBook.Taken.selector);
        book.defineCode(BRAVO, "Duplicate");

        book.retire(ALPHA);
        vm.expectRevert(CodeBook.Taken.selector);
        book.defineCode(ALPHA, "Retired duplicate");
        assertEq(book.liveCount(), 1);
        assertEq(book.codesSince(0).length, 2);
    }

    function test_solidity_alias_rejects_unauthorized_and_invalid_inputs() public {
        vm.prank(outsider);
        vm.expectRevert(CodeBook.NotCompiler.selector);
        book.defineCode(ALPHA, "Unauthorized");

        vm.expectRevert(CodeBook.BadCode.selector);
        book.defineCode("alphA", "Invalid");

        vm.expectRevert(CodeBook.BadPhrase.selector);
        book.defineCode(ALPHA, "");

        assertEq(book.liveCount(), 0);
        assertEq(book.codesSince(0).length, 0);
    }

    function test_unknown_selector_and_malformed_definition_revert() public {
        (bool unknownOk, ) = address(book).call(hex"deadbeef");
        assertFalse(unknownOk);

        bytes4 selector = bytes4(keccak256("define(bytes5,string)"));
        (bool malformedOk, ) = address(book).call(abi.encodePacked(selector));
        assertFalse(malformedOk);

        (bool emptyOk, ) = address(book).call(new bytes(0));
        assertFalse(emptyOk);
        assertEq(book.liveCount(), 0);
        assertEq(book.codesSince(0).length, 0);
    }

    function test_rejects_eth() public {
        vm.deal(address(this), 2 ether);
        (bool plainOk, ) = address(book).call{value: 1 ether}(new bytes(0));
        assertFalse(plainOk);
        assertEq(address(book).balance, 0);

        bytes memory input = abi.encodeWithSignature(
            "define(bytes5,string)", ALPHA, "No payment"
        );
        (bool definitionOk, ) = address(book).call{value: 1 ether}(input);
        assertFalse(definitionOk);
        assertEq(address(book).balance, 0);
        assertEq(book.liveCount(), 0);
        _assertEntry(ALPHA, "", false, 0);
    }

    function testFuzz_valid_ascii_phrase_lengths(uint256 seed) public {
        uint256 length = bound(seed, 1, 64);
        string memory phrase = _asciiPhrase(length);
        _define(ALPHA, phrase);
        _assertEntry(ALPHA, phrase, false, START);
        assertEq(book.expand(_single(ALPHA)), phrase);
        assertEq(book.liveCount(), 1);
    }

    function testFuzz_code_validation(bytes5 code) public {
        bool valid = true;
        for (uint256 i; i < 5; ++i) {
            uint8 letter = uint8(code[i]);
            if (letter < 65 || letter > 90) {
                valid = false;
                break;
            }
        }

        if (valid) {
            _define(code, "Valid phrase");
            _assertEntry(code, "Valid phrase", false, START);
            assertEq(book.liveCount(), 1);
        } else {
            _expectBadCode(code);
            assertEq(book.liveCount(), 0);
            assertEq(book.codesSince(0).length, 0);
        }
    }
}
