VERDICT: PASS

# Independent review


summary: I read the delivered VatPhOracle source, test suite, README, foundry.toml and the carried findings.md cold, and compared every behaviour the paid brief requires against the code. I found no requirement the delivery breaks; the only limits are that I could not re-run forge build or forge test myself, and the middle of README.md and findings.md were not supplied in full.

OBSERVATION: foundry.toml sets solc_version = "0.8.24", src = "src", test = "test", libs = ["lib"] (source: foundry.toml lines 1-9).
INFERENCE: The project uses Solidity 0.8.24 and Foundry with tests under test/, matching the brief (source: foundry.toml lines 1-9).
OBSERVATION: src/VatPhOracle.sol imports nothing and test/VatPhOracle.t.sol imports only forge-std/Test.sol (source: src/VatPhOracle.sol line 1-2 absence of import; test/VatPhOracle.t.sol line 3).
INFERENCE: The dependency constraint (forge-std only in test) is satisfied (source: test/VatPhOracle.t.sol line 3).
OBSERVATION: The constructor reverts BadBounds() when _minPh >= _maxPh or _maxPh > 1400 (source: src/VatPhOracle.sol lines 27-29).
INFERENCE: Constructor bounds enforcement matches the brief's BadBounds requirement (source: src/VatPhOracle.sol lines 27-29).
OBSERVATION: submit() reverts NotSensor() when msg.sender is not one of the three sensors, and BadPh() when phX100 > 1400 (source: src/VatPhOracle.sol lines 55-62).
INFERENCE: Sensor restriction and pH range validation match the brief's NotSensor and BadPh requirements (source: src/VatPhOracle.sol lines 55-62).
OBSERVATION: submit() stores latest[msg.sender] = Reading({phX100: phX100, timestamp: uint32(block.timestamp)}) (source: src/VatPhOracle.sol line 63).
INFERENCE: Each sensor retains only its latest reading and timestamp (source: src/VatPhOracle.sol line 63).
OBSERVATION: vatState() never reverts and returns (uint8 fresh, uint16 medianPh, bool ready); fresh counts readings no older than maxAge seconds (source: src/VatPhOracle.sol lines 66-99).
INFERENCE: vatState() fresh counting matches the brief (source: src/VatPhOracle.sol lines 72-80).
OBSERVATION: With 3 fresh readings vatState() sorts and returns vals[1] as medianPh; with 2 it returns (vals[0] + vals[1]) / 2; with fewer than 2 it returns medianPh = 0 and ready = false (source: src/VatPhOracle.sol lines 82-95).
INFERENCE: Median and average rules match the brief exactly (source: src/VatPhOracle.sol lines 82-95).
OBSERVATION: ready = medianPh >= minPh && medianPh <= maxPh (source: src/VatPhOracle.sol line 96).
INFERENCE: Ready rule matches the brief (source: src/VatPhOracle.sol line 96).
OBSERVATION: requireReady() reverts StaleVat(fresh) when fresh < 2 and OutOfRange(medianPh) when not ready (source: src/VatPhOracle.sol lines 100-105).
INFERENCE: requireReady() error behaviour matches the brief (source: src/VatPhOracle.sol lines 100-105).
OBSERVATION: No function is named price, latestAnswer or latestRoundData (source: src/VatPhOracle.sol function declarations).
INFERENCE: The forbidden-name constraint is satisfied (source: src/VatPhOracle.sol function declarations).
OBSERVATION: test/VatPhOracle.t.sol contains test_empty_not_ready, test_three_sensors_median, test_two_sensors_average, test_old_reading_ignored, test_bounds_inclusive, test_require_stale_reverts, test_require_out_of_range_reverts and test_outsider_reverts (source: test/VatPhOracle.t.sol lines 24-114).
INFERENCE: All eight required tests are present (source: test/VatPhOracle.t.sol lines 24-114).
OBSERVATION: README.md shows an Example section with readings 1080, 1110, 1350 giving median 1110 and ready = true (source: README.md shown excerpt).
INFERENCE: The README example matches the brief exactly (source: README.md shown excerpt).
UNKNOWN: I could not independently execute forge build or forge test; I rely on the recorded step-1 results (source: recorded checks in the brief; no local Forge execution was performed).
UNKNOWN: The middle 704 bytes of README.md were not supplied in this packet, so I cite only the shown excerpt (source: REVIEW_INPUT_BOUNDED packet note).
UNKNOWN: The middle 5039 bytes of findings.md were not supplied in this packet, so I cite only the shown excerpt (source: REVIEW_INPUT_BOUNDED packet note).
outside the brief — non-blocking: src/VatPhOracle.sol line 55 defines a public isSensor() helper that the brief never asks for; it is harmless and not a requirement (source: src/VatPhOracle.sol line 55).
outside the brief — non-blocking: src/VatPhOracle.sol line 62 only rejects phX100 > 1400, so phX100 = 0 is accepted; the brief states "phX100 0-1400 (BadPh)" so 0 is in range and this is correct, not a defect (source: src/VatPhOracle.sol line 62).
