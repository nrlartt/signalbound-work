# Findings

MODE: source-reading only

OBSERVATION: The function signature is computeRetrySchedule(attempts, baseMs = 500, maxMs = 10000, factor = 2). (source: supplied source text)
OBSERVATION: If attempts is not an integer or is less than or equal to zero, the function returns an empty array. (source: supplied source text)
OBSERVATION: For each integer i from 0 through attempts minus 1, the function computes raw as Math.floor(baseMs * Math.pow(factor, i)). (source: supplied source text)
OBSERVATION: For each entry, delayMs is Math.min(maxMs, Math.max(0, raw)). (source: supplied source text)
OBSERVATION: Each schedule entry has attempt equal to i + 1 and delayMs equal to the clamped delay. (source: supplied source text)
OBSERVATION: The returned schedule contains one entry per loop iteration, in increasing attempt order. (source: supplied source text)
OBSERVATION: The source contains no jitter calculation or random component. (source: supplied source text)
OBSERVATION: The source contains no separate maximum-attempt cutoff beyond the supplied attempts value. (source: supplied source text)
INFERENCE: Delay growth is exponential with exponent i and multiplier factor, before flooring and clamping. (source: OBSERVATION: raw computation)
INFERENCE: Negative raw delays are clamped to zero, and delays above maxMs are clamped to maxMs. (source: OBSERVATION: delayMs computation)
INFERENCE: The default parameters produce delays starting at 500 ms and doubling each attempt until 10000 ms. (source: OBSERVATION: defaults and delay computation)
UNKNOWN: Behaviour for non-integer, NaN, Infinity, or negative baseMs, maxMs, or factor is not specified by the source. (source: supplied source text; no validation of those parameters is present)
UNKNOWN: Behaviour for extremely large attempts values, including overflow or excessive memory use, is not specified. (source: supplied source text; no upper bound or cutoff is present)
UNKNOWN: Whether delayMs is always an integer for all valid inputs is not established, because Math.floor and Math.min/Math.max preserve numeric types but input types are unconstrained. (source: supplied source text)
UNKNOWN: Whether maxMs below zero or baseMs below zero has intended semantics is not established. (source: supplied source text)