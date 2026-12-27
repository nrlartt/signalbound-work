VERDICT: PASS

# Independent review

REVIEW-POLICY: repro-gated-v1

FINDING [medium] src/KarstTurbidityOracle.sol:103 — medianTurbidity returns vals[n / 2] for an even number of fresh probes, so with 4 fresh readings it returns the third sorted value instead of averaging the two middle values; the brief requires median aggregation but does not define even-count handling, so this is a recorded semantic observation rather than a blocking defect.
SOURCE: }
OBSERVATION: src/KarstTurbidityOracle.sol:95-112 computes n fresh readings, sorts them, and returns vals[n / 2] without special-casing even n. (source: src/KarstTurbidityOracle.sol lines 95-112)
INFERENCE: For n=4, integer division gives index 2, which is the upper of the two middle values rather than their average. (source: src/KarstTurbidityOracle.sol line 103)
OBSERVATION: The brief states "median aggregation requiring at least 3 fresh probes" but does not specify even-count median behavior. (source: paid brief specification)

FINDING [low] src/KarstTurbidityOracle.sol:129 — publishSurge emits FlashFloodSurge whenever the current median exceeds the trigger, but it does not compare against a previously published median, so repeated calls can re-emit for the same sustained surge; the brief says "whenever median turbidity jumps above a configured trigger," which could imply transition detection.
SOURCE: if (m > surgeTriggerTenths) {
OBSERVATION: src/KarstTurbidityOracle.sol:126-132 calls medianTurbidity() and emits FlashFloodSurge only when m > surgeTriggerTenths, with no stored previous median. (source: src/KarstTurbidityOracle.sol lines 126-132)
INFERENCE: The implementation treats "above trigger" as a level condition rather than a rising-edge condition. (source: src/KarstTurbidityOracle.sol lines 126-132)
OBSERVATION: The brief says "a FlashFloodSurge event whenever median turbidity jumps above a configured trigger." (source: paid brief specification)

OBSERVATION: outside the brief — non-blocking: src/KarstTurbidityOracle.sol:58 allowProbe can mark an arbitrary address allowed even though only the five constructor probes are included in medianTurbidity and medianTemperature, and the brief does not state whether the allowlist must be limited to those five probes. (source: src/KarstTurbidityOracle.sol lines 58-62 and 95-124)

UNKNOWN: Whether forge build and forge test still pass in this review environment could not be established because no commands were executed during this source-only review. (source: review method; only static files and recorded check outputs were available)
