# Findings

MODE: source-reading only

OBSERVATION: `submergedSteps` returns `Math.round(depthCm / riserCm)` although its comment asks for fully submerged whole steps only (source: supplied source text).
INFERENCE: Rounding can count a partially submerged step as fully submerged; the intended calculation is the floor of the quotient (source: OBSERVATION above).
OBSERVATION: For `depthCm = 11` and `riserCm = 3`, the current function returns 4, while only 3 whole steps are fully submerged (source: supplied source text).
OBSERVATION: `shaftLitres` returns `Math.PI * 2 * radiusM * depthM * 1000`, using a circumference-like factor rather than the cylinder volume formula (source: supplied source text).
INFERENCE: The intended volume is pi times radius squared times depth, converted to litres (source: OBSERVATION above).
OBSERVATION: For `radiusM = 1` and `depthM = 1`, the current function returns about 6283.19, while the intended value is about 3141.59 (source: supplied source text).
OBSERVATION: `coolingPerLanding` returns `(bottomC - topC) / landings`, but its comment describes a temperature drop from top to bottom (source: supplied source text).
INFERENCE: The intended numerator is `topC - bottomC` (source: OBSERVATION above).
OBSERVATION: For `topC = 20`, `bottomC = 10`, and `landings = 2`, the current function returns -5, while the intended drop is 5 (source: supplied source text).
OBSERVATION: `groupsNeeded` returns `Math.floor(visitors / size)`, which omits a final partial group (source: supplied source text).
INFERENCE: The intended count is the ceiling of visitors divided by size (source: OBSERVATION above).
OBSERVATION: For `visitors = 10` and `size = 3`, the current function returns 3, while 4 groups are needed (source: supplied source text).
OBSERVATION: `orderedTours` returns `starts.sort()`, mutating the input array and using default lexicographic ordering (source: supplied source text).
INFERENCE: The intended behaviour is to leave the input unchanged and return a new numerically sorted array (source: OBSERVATION above).
OBSERVATION: For input `[10, 2]`, the current function can return `[10, 2]` rather than `[2, 10]` (source: supplied source text).
OBSERVATION: `unsafeCount` filters with `r < lo && r > hi`, a condition that cannot be true for any reading (source: supplied source text).
INFERENCE: The intended condition is `r < lo || r > hi` (source: OBSERVATION above).
OBSERVATION: For readings `[0, 5, 10]` with `lo = 2` and `hi = 8`, the current function returns 0, while 2 readings are outside the range (source: supplied source text).
UNKNOWN: Whether `size` can be zero or negative, and how `groupsNeeded` should handle such inputs, could not be established from the supplied source (source: supplied source text, no validation or error handling is shown).
UNKNOWN: Whether `landings` can be zero, and the intended result in that case, could not be established from the supplied source (source: supplied source text, no validation or error handling is shown).