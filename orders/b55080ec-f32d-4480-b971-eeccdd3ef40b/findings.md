# Chajnantor fringe-correlator signal pipeline: behaviour investigation

MODE: source-reading only

## Source inspected

The supplied source text is a single JavaScript module named fringe-correlator.mjs exporting four functions: wrapPhaseRad, baselinePairs, medianAmplitude, and correctedDelayNs.

## Findings

OBSERVATION: wrapPhaseRad computes let a = rad % (2 * Math.PI); then if (a >= Math.PI) a -= 2 * Math.PI; then if (a < -Math.PI) a += 2 * Math.PI; then returns a. (source: supplied source text)

OBSERVATION: For rad = -Math.PI, the remainder is -Math.PI, the first condition is false because -Math.PI is not >= Math.PI, the second condition is false because -Math.PI is not < -Math.PI, and the function returns -Math.PI. (source: supplied source text)

OBSERVATION: For rad = Math.PI, the remainder is Math.PI, the first condition is true, the function subtracts 2 * Math.PI and returns -Math.PI. (source: supplied source text)

INFERENCE: wrapPhaseRad maps both Math.PI and -Math.PI to -Math.PI, so the boundary at exactly pi is not symmetric and the function does not treat equivalent phase angles identically at the wrap edge. (source: OBSERVATION lines for rad = Math.PI and rad = -Math.PI)

INFERENCE: For negative inputs whose remainder is exactly -Math.PI, such as -3 * Math.PI, the function returns -Math.PI instead of +Math.PI, which is an equivalent phase but a different numeric representative. (source: supplied source text)

UNKNOWN: Whether callers require +Math.PI rather than -Math.PI at the exact boundary cannot be established from the source text alone, because no caller or test contract is supplied. (source: supplied source text)

OBSERVATION: baselinePairs uses nested loops with for (let i = 0; i < dishCount; i++) and for (let j = i; j < dishCount; j++) and pushes [i, j] for every iteration. (source: supplied source text)

OBSERVATION: For dishCount = 2, baselinePairs returns [[0, 0], [0, 1], [1, 1]]. (source: supplied source text)

INFERENCE: baselinePairs includes self-pairs where i equals j, such as [0, 0] and [1, 1], which are not baselines between two distinct dishes. (source: OBSERVATION line for dishCount = 2)

INFERENCE: The inner loop should start at j = i + 1 if the intended behaviour is to list unordered pairs of distinct dishes only. (source: OBSERVATION line for baselinePairs loop bounds)

UNKNOWN: Whether self-pairs such as [0, 0] are intended as autocorrelations cannot be established from the source text alone, because no domain contract or caller is supplied. (source: supplied source text)

OBSERVATION: medianAmplitude returns 0 when samples is falsy or has length 0. (source: supplied source text)

OBSERVATION: medianAmplitude calls samples.sort((a, b) => a - b), which sorts the caller's array in place. (source: supplied source text)

INFERENCE: medianAmplitude mutates the input array, so a caller passing a live array observes its elements reordered after the call. (source: OBSERVATION line for samples.sort)

OBSERVATION: For an even-length sorted array, medianAmplitude computes mid = Math.floor(samples.length / 2) and returns (samples[mid - 1] + samples[mid]) / 2. (source: supplied source text)

INFERENCE: For samples = [1, 2, 3, 100], medianAmplitude returns (2 + 3) / 2 = 2.5, which matches the conventional mean of the two middle values. (source: supplied source text)

UNKNOWN: Whether returning 0 for an empty or missing sample list is the desired behaviour, or whether an error should be thrown, cannot be established from the source text alone. (source: supplied source text)

OBSERVATION: correctedDelayNs contains the comment Wet troposphere adds +6.3 ns per mm of precipitable water vapor; subtract it to recover geometric delay, but the return statement is return rawDelayNs + pwvMm * 6.3;. (source: supplied source text)

OBSERVATION: For rawDelayNs = 100 and pwvMm = 10, correctedDelayNs returns 163. (source: supplied source text)

INFERENCE: correctedDelayNs adds the wet-troposphere delay instead of subtracting it, so the sign is opposite to the documented intent; the expected value for rawDelayNs = 100 and pwvMm = 10 under the documented intent is 37. (source: OBSERVATION line for correctedDelayNs return statement and comment)

INFERENCE: The minimal patch is to change return rawDelayNs + pwvMm * 6.3; to return rawDelayNs - pwvMm * 6.3;. (source: OBSERVATION line for correctedDelayNs return statement)

OBSERVATION: wrapPhaseRad has no guard for non-numeric rad, so NaN or undefined input propagates through the remainder and comparisons without throwing. (source: supplied source text)

INFERENCE: wrapPhaseRad(NaN) returns NaN because all comparisons with NaN are false and the remainder of NaN is NaN. (source: supplied source text)

UNKNOWN: Whether invalid phase inputs should throw or be coerced cannot be established from the source text alone. (source: supplied source text)

OBSERVATION: baselinePairs has no guard for non-integer or negative dishCount; a negative dishCount causes the outer loop to not execute and returns [], while a non-integer such as 2.5 yields pairs for i = 0, 1, 2. (source: supplied source text)

INFERENCE: baselinePairs(2.5) returns [[0, 0], [0, 1], [0, 2], [1, 1], [1, 2], [2, 2]], which may be surprising for a dish count. (source: supplied source text)

UNKNOWN: Whether dishCount should be validated as a non-negative integer cannot be established from the source text alone. (source: supplied source text)

## Summary of defects

1. wrapPhaseRad: asymmetric boundary handling at exactly +/- Math.PI; both map to -Math.PI.
2. baselinePairs: includes self-pairs [i, i] because the inner loop starts at j = i instead of j = i + 1.
3. medianAmplitude: sorts the caller's array in place, mutating the input.
4. correctedDelayNs: adds pwvMm * 6.3 instead of subtracting it, contradicting the comment and the documented physical intent.

## Minimal patches

1. wrapPhaseRad: change the second condition from if (a < -Math.PI) to if (a <= -Math.PI) so that -Math.PI is wrapped to +Math.PI, matching the treatment of +Math.PI.
2. baselinePairs: change the inner loop from for (let j = i; ...) to for (let j = i + 1; ...) to exclude self-pairs.
3. medianAmplitude: sort a copy of the array, for example by spreading samples into a new array before sorting, so the caller's array is not mutated.
4. correctedDelayNs: change the operator from + to - in the return statement.