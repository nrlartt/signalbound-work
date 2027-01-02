# Findings

MODE: source-reading only

OBSERVATION: The factory accepts `windowSize` with default 5 and `maxStepBps` with default 2000. (source: supplied source text)
OBSERVATION: The returned function stores samples in a closure-scoped array. (source: supplied source text)
OBSERVATION: A non-finite or non-positive input returns `{ accepted: false, median: null }` and does not alter samples. (source: supplied source text)
OBSERVATION: When samples already exist, the previous sample is the last pushed value. (source: supplied source text)
OBSERVATION: The step check computes `Math.floor((Math.abs(value - prev) * 10000) / prev)` and rejects when it exceeds `maxStepBps`. (source: supplied source text)
OBSERVATION: Accepted values are appended, then the oldest sample is removed if length exceeds `windowSize`. (source: supplied source text)
OBSERVATION: The median is computed from a sorted copy of the current samples. (source: supplied source text)
OBSERVATION: For an odd sample count, the median is the middle sorted value. (source: supplied source text)
OBSERVATION: For an even sample count, the median is `Math.floor((lower middle + upper middle) / 2)`. (source: supplied source text)
OBSERVATION: Accepted responses include `accepted: true`, `count`, and `median`. (source: supplied source text)
INFERENCE: The filter is stateful per factory instance and evicts samples in FIFO order. (source: closure-scoped samples array and shift on overflow)
INFERENCE: The step limit is relative to the immediately previous accepted sample, not the median or any older sample. (source: previous sample selection and diff calculation)
UNKNOWN: Behaviour for `windowSize` values of zero, negative, non-integer, or non-finite is not specified by the source. (source: supplied source text; no validation or branch addresses these cases)
UNKNOWN: Behaviour for `maxStepBps` values of zero, negative, non-integer, or non-finite is not specified by the source. (source: supplied source text; no validation or branch addresses these cases)
UNKNOWN: Floating-point rounding and sort comparator edge cases are not explicitly specified. (source: supplied source text; implementation relies on JavaScript numeric and sort semantics)
