# CalibrationBook independent verification

## Findings

NO-FINDINGS: The delivered implementation, required test coverage, documentation and recorded build and test results satisfy the paid brief on source inspection. (source: paid brief, all four delivered files and step 1 recorded checks)

## Contract verification

OBSERVATION: The constructor assigns the deploying address as the immutable inspector, and the inspector modifier rejects unauthorized callers with NotInspector. (source: src/CalibrationBook.sol, constructor and onlyInspector)
OBSERVATION: Registration enforces the inspector role, validates tags, rejects kinds above 3 with BadKind and rejects previously registered tags with TagTaken. (source: src/CalibrationBook.sol, registerInstrument)
OBSERVATION: Tag validation accepts uppercase ASCII letters and digits, requires at least two meaningful bytes and rejects nonzero bytes following padding. (source: src/CalibrationBook.sol, _validateTag)
INFERENCE: The validator and fixed bytes8 input enforce the required two-to-eight-character, left-aligned, zero-padded encoding. (source: src/CalibrationBook.sol, registerInstrument and _validateTag)
OBSERVATION: Calibration requires the inspector and rejects unknown or retired instruments with UnknownInstrument or Retired respectively. (source: src/CalibrationBook.sol, calibrate, _requireInstrument and _activeInstrument)
OBSERVATION: Calibration rejects offsets outside the inclusive range from -500 through 500 with OffsetTooLarge. (source: src/CalibrationBook.sol, calibrate)
OBSERVATION: Successful calibration stores the signed offset and block timestamp and increments the instrument's check count. (source: src/CalibrationBook.sol, calibrate)
OBSERVATION: Retirement sets the retired flag, which prevents subsequent calibration through the active-instrument check. (source: src/CalibrationBook.sol, retire and _activeInstrument)
OBSERVATION: instrumentOf returns the five required fields in the specified order and types. (source: src/CalibrationBook.sol, instrumentOf)
OBSERVATION: isDue checks for zero calibrations or a deadline strictly earlier than the current timestamp, widening both operands before addition. (source: src/CalibrationBook.sol, isDue)
OBSERVATION: corrected subtracts the latest signed offset from the raw reading using int256 arithmetic. (source: src/CalibrationBook.sol, corrected)
INFERENCE: The widened correction result preserves the required subtraction across the full int32 input range and permitted offsets. (source: src/CalibrationBook.sol, corrected and calibrate)
OBSERVATION: Registered, Calibrated and RetiredInstrument have the required parameter types and indexed tags and are emitted by their respective operations. (source: src/CalibrationBook.sol, event declarations, registerInstrument, calibrate and retire)
OBSERVATION: The application contract contains no payable entry points, ether transfers, token operations or external dependency imports. (source: src/CalibrationBook.sol, complete file)

## Test coverage

OBSERVATION: test_register_and_read verifies inspector assignment, initial record values, registration event emission and separate instrument records. (source: test/CalibrationBook.t.sol, setUp, _assertRecord and test_register_and_read)
OBSERVATION: test_lowercase_tag_rejected, test_gap_in_tag_rejected and test_single_letter_tag_rejected submit malformed tags and expect BadTag. (source: test/CalibrationBook.t.sol, named tests and _expectBadTag)
OBSERVATION: test_bad_kind exercises invalid kind values and confirms that kind 3 remains valid. (source: test/CalibrationBook.t.sol, test_bad_kind)
OBSERVATION: test_tag_taken attempts duplicate registration with both matching and different kinds and verifies preservation of the existing record. (source: test/CalibrationBook.t.sol, test_tag_taken)
OBSERVATION: test_calibrate_stores_offset checks calibration events, signed offsets, timestamps and increasing check counts across two calibrations. (source: test/CalibrationBook.t.sol, test_calibrate_stores_offset and _assertRecord)
OBSERVATION: test_offset_bounds_inclusive exercises both permitted endpoints, while test_offsets_outside_bounds_rejected checks adjacent invalid values and int16 extremes. (source: test/CalibrationBook.t.sol, named tests and _expectBadOffset)
OBSERVATION: test_retired_cannot_calibrate verifies the retirement event, Retired rejection and preservation of calibration data. (source: test/CalibrationBook.t.sol, test_retired_cannot_calibrate)
OBSERVATION: test_due_when_never_checked exercises three maximum ages before calibration. (source: test/CalibrationBook.t.sol, test_due_when_never_checked)
OBSERVATION: test_due_after_max_age checks the instant before the deadline, equality and the first second after expiry. (source: test/CalibrationBook.t.sol, test_due_after_max_age)
OBSERVATION: test_corrected_subtracts_offset checks positive, negative and zero offsets against signed raw readings. (source: test/CalibrationBook.t.sol, test_corrected_subtracts_offset)
OBSERVATION: test_only_inspector impersonates an outsider, expects NotInspector for all three state-changing operations and subsequently exercises authorized calls. (source: test/CalibrationBook.t.sol, test_only_inspector)
OBSERVATION: Additional tests exercise unknown instruments, all four kinds, tag boundaries, independent records, timestamp zero, widened arithmetic and fuzzed inputs. (source: test/CalibrationBook.t.sol, complete test suite)
INFERENCE: All 13 explicitly required test names are present and exercise their corresponding behaviors through assertions or expected reverts. (source: paid brief required-test list and test/CalibrationBook.t.sol, named tests and assertion helpers)

## Configuration and documentation

OBSERVATION: The Foundry configuration selects Solidity 0.8.24 and identifies src and test as the application and test directories. (source: foundry.toml, lines 1–8)
OBSERVATION: Both Solidity files pin their compiler pragma to 0.8.24. (source: src/CalibrationBook.sol:2 and test/CalibrationBook.t.sol:2)
OBSERVATION: The only external library import in the delivered Solidity files is forge-std/Test.sol in the test file. (source: test/CalibrationBook.t.sol:4–5 and src/CalibrationBook.sol, complete file)
OBSERVATION: The dependency preparation result lists both forge-std and openzeppelin-contracts. (source: step 1 recorded foundry-deps output)
INFERENCE: The dependency preparation result alone does not establish that CalibrationBook depends on OpenZeppelin. (source: step 1 recorded foundry-deps output and the complete import lists of both delivered Solidity files)
OBSERVATION: The README explains left alignment, right zero padding and the worked TH01 example with its eight-byte hexadecimal representation. (source: README.md, Tag encoding)
OBSERVATION: The README defines the offset as instrument reading minus reference reading and demonstrates correction with a numerical example. (source: README.md, Calibration and sign convention)

## Recorded execution and verification limits

OBSERVATION: The recorded forge build passed while compiling 21 files with Solc 0.8.24. (source: step 1 recorded forge build output)
OBSERVATION: The recorded forge test run reports one successful suite with 43 passed, zero failed and zero skipped tests. (source: step 1 recorded forge test output)
OBSERVATION: The delivered test contract contains 37 ordinary test functions and six fuzz test functions. (source: test/CalibrationBook.t.sol, complete function declarations)
INFERENCE: The recorded total of 43 tests agrees with the number of test functions in the delivered suite. (source: test/CalibrationBook.t.sol, complete function declarations and step 1 recorded forge test output)
UNKNOWN: I could not independently reproduce compilation or test execution because this verification inspected the supplied source and recorded results without executing Foundry. (source: four carried files and step 1 recorded build and test summaries, which provide prior execution evidence only)
UNKNOWN: I could not establish the exact installed dependency inventory or individual fuzz-run inputs because the carried files and recorded summaries contain neither the assembled dependency tree nor per-run execution traces. (source: foundry.toml, carried file inventory and step 1 recorded foundry-deps and forge test outputs)