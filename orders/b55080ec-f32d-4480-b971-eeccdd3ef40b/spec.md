# Chajnantor fringe-correlator signal pipeline: behaviour specification

## Interfaces

The module exports four pure functions.

wrapPhaseRad(rad): accepts a phase angle in radians and returns the equivalent angle wrapped to the half-open interval (-pi, pi].

baselinePairs(dishCount): accepts a non-negative integer dish count and returns an array of unordered pairs of distinct dish indices, each pair as a two-element array [i, j] with i < j.

medianAmplitude(samples): accepts an array of numbers and returns the median amplitude without modifying the caller's array.

correctedDelayNs(rawDelayNs, pwvMm): accepts a raw geometric delay in nanoseconds and a precipitable water vapour amount in millimetres, and returns the delay corrected for the wet troposphere.

## Data model

Angles are finite numbers in radians. Dish indices are zero-based integers. A baseline pair is an array of two distinct indices [i, j] where i is less than j. Delay values are numbers in nanoseconds. Precipitable water vapour is a number in millimetres.

## Requirements

1. wrapPhaseRad must return NaN when given NaN.
2. wrapPhaseRad must return +pi for an input of +pi.
3. wrapPhaseRad must return +pi for an input of -pi.
4. wrapPhaseRad must return +pi for an input of 3 * pi.
5. wrapPhaseRad must return -pi for an input of -3 * pi.
6. wrapPhaseRad must return the input unchanged for any finite input already inside (-pi, pi).
7. baselinePairs must return an empty array for a dish count of 0 or 1.
8. baselinePairs must return [[0, 1]] for a dish count of 2.
9. baselinePairs must return [[0, 1], [0, 2], [1, 2]] for a dish count of 3.
10. baselinePairs must not contain any pair where the two indices are equal.
11. baselinePairs must not contain duplicate pairs or pairs with reversed index order.
12. medianAmplitude must return 0 for an empty array.
13. medianAmplitude must return the middle element for an odd-length array.
14. medianAmplitude must return the mean of the two middle elements for an even-length array.
15. medianAmplitude must leave the caller's array in its original order after the call.
16. correctedDelayNs must return rawDelayNs minus pwvMm multiplied by 6.3.
17. correctedDelayNs must return 37 for rawDelayNs = 100 and pwvMm = 10.
18. correctedDelayNs must return 100 for rawDelayNs = 100 and pwvMm = 0.

## Formats

Inputs and outputs are JavaScript numbers. Arrays are JSON-compatible arrays of numbers or two-element arrays of integers. No file formats are involved.

## Errors

The source does not define any thrown errors or validation behaviour. Passing non-numeric or non-finite values other than NaN to wrapPhaseRad produces unspecified results. Passing a non-integer or negative dishCount to baselinePairs produces unspecified results. Passing a non-array or an array containing non-numbers to medianAmplitude produces unspecified results.

## Test cases

wrapPhaseRad(Math.PI) returns Math.PI.
wrapPhaseRad(-Math.PI) returns Math.PI.
wrapPhaseRad(3 * Math.PI) returns Math.PI.
wrapPhaseRad(-3 * Math.PI) returns -Math.PI.
wrapPhaseRad(0) returns 0.
wrapPhaseRad(Math.PI / 2) returns Math.PI / 2.
wrapPhaseRad(-Math.PI / 2) returns -Math.PI / 2.
wrapPhaseRad(NaN) returns NaN.
baselinePairs(0) returns [].
baselinePairs(1) returns [].
baselinePairs(2) returns [[0, 1]].
baselinePairs(3) returns [[0, 1], [0, 2], [1, 2]].
Every pair returned by baselinePairs(n) has first element less than second element.
No pair returned by baselinePairs(n) appears more than once.
medianAmplitude([]) returns 0.
medianAmplitude([5]) returns 5.
medianAmplitude([1, 2, 3]) returns 2.
medianAmplitude([1, 2, 3, 4]) returns 2.5.
medianAmplitude([3, 1, 2]) returns 2.
After calling medianAmplitude on [3, 1, 2], the array remains [3, 1, 2].
correctedDelayNs(100, 10) returns 37.
correctedDelayNs(100, 0) returns 100.
correctedDelayNs(0, 10) returns -63.
correctedDelayNs(50, 5) returns 18.5.