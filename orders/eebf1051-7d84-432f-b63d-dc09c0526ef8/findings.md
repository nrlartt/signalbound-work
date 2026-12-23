# Findings

MODE: source-reading only

## Source read

OBSERVATION: The supplied source is a single JavaScript module exporting five functions: ropeMassKg, breakingLoadKn, twistGrade, walkPasses and coilTag (source: supplied source text).

## ropeMassKg

OBSERVATION: ropeMassKg(lengthM, diameterMm, fibre) returns 0 when lengthM <= 0 or diameterMm <= 0 (source: supplied source text).

OBSERVATION: ropeMassKg uses fibre === 'hemp' ? 0.00062 : fibre === 'manila' ? 0.00058 : 0.00066, so any fibre value other than exactly 'hemp' or 'manila' falls back to 0.00066 (source: supplied source text).

OBSERVATION: ropeMassKg computes lengthM * diameterMm * diameterMm * k, formats with toFixed(2), then wraps with Number() (source: supplied source text).

INFERENCE: Because toFixed(2) rounds to two decimals before Number() converts back, ropeMassKg returns a numeric value rounded to two decimal places rather than full precision (source: supplied source text).

INFERENCE: Passing a non-numeric fibre such as undefined, null or a number causes the fallback coefficient 0.00066 to be used instead of throwing or returning 0 (source: supplied source text).

INFERENCE: Passing NaN for lengthM or diameterMm skips the guard because NaN <= 0 is false, so NaN propagates into the multiplication and the result is NaN (source: supplied source text).

INFERENCE: Passing a numeric string such as '10' for lengthM or diameterMm passes the guard because '10' <= 0 is false, and JavaScript coerces the string to a number in the multiplication (source: supplied source text).

INFERENCE: Passing a non-numeric string such as 'abc' for lengthM or diameterMm passes the guard because 'abc' <= 0 is false, but the multiplication yields NaN and toFixed(2) on NaN throws a TypeError (source: supplied source text).

UNKNOWN: Whether callers ever pass negative, zero, NaN, string or object arguments in practice cannot be established from a source reading alone (source: supplied source text; no call sites or tests were supplied).

## breakingLoadKn

OBSERVATION: breakingLoadKn(diameterMm) returns 0 when diameterMm <= 0 (source: supplied source text).

OBSERVATION: breakingLoadKn returns Math.round(diameterMm * diameterMm * 0.052) otherwise (source: supplied source text).

INFERENCE: breakingLoadKn returns an integer because Math.round always returns an integer (source: supplied source text).

INFERENCE: Passing NaN skips the guard because NaN <= 0 is false, and NaN * NaN * 0.052 is NaN, so Math.round(NaN) returns NaN (source: supplied source text).

INFERENCE: Passing a numeric string coerces to a number in the multiplication; passing a non-numeric string yields NaN from Math.round(NaN), which is NaN (source: supplied source text).

UNKNOWN: Whether callers ever pass invalid or non-numeric diameters cannot be established from a source reading alone (source: supplied source text; no call sites or tests were supplied).

## twistGrade

OBSERVATION: twistGrade(turnsPerM) returns 'hard-laid' when turnsPerM >= 40 (source: supplied source text).

OBSERVATION: twistGrade returns 'common-laid' when turnsPerM >= 22 (source: supplied source text).

OBSERVATION: twistGrade returns 'soft-laid' for all remaining cases (source: supplied source text).

INFERENCE: The grade thresholds are inclusive at the lower bound: exactly 40 is hard-laid and exactly 22 is common-laid (source: supplied source text).

INFERENCE: There is no upper bound on turnsPerM, so arbitrarily large values still return 'hard-laid' (source: supplied source text).

INFERENCE: Negative turnsPerM values return 'soft-laid' because they fail both guards (source: supplied source text).

INFERENCE: Passing NaN returns 'soft-laid' because NaN >= 40 and NaN >= 22 are both false (source: supplied source text).

INFERENCE: Passing a numeric string coerces to a number in the comparison; passing a non-numeric string yields false for both comparisons and returns 'soft-laid' (source: supplied source text).

UNKNOWN: Whether callers ever pass negative, NaN or non-numeric turn counts cannot be established from a source reading alone (source: supplied source text; no call sites or tests were supplied).

## walkPasses

OBSERVATION: walkPasses(strandLenM, walkLenM) returns 0 when strandLenM < 0 or walkLenM < 0 (source: supplied source text).

OBSERVATION: walkPasses returns Math.ceil(strandLenM / walkLenM) otherwise (source: supplied source text).

INFERENCE: walkPasses(500, 0) returns Infinity because strandLenM is not negative, walkLenM is not negative, and 500 / 0 is Infinity, so Math.ceil(Infinity) is Infinity (source: supplied source text).

INFERENCE: walkPasses(0, 0) returns NaN because 0 / 0 is NaN and Math.ceil(NaN) is NaN (source: supplied source text).

INFERENCE: walkPasses(0, positive) returns 0 because 0 / positive is 0 and Math.ceil(0) is 0 (source: supplied source text).

INFERENCE: walkPasses(positive, 0) returns Infinity (source: supplied source text).

INFERENCE: Passing NaN for either argument skips the negative guard because NaN < 0 is false, and the division yields NaN, so Math.ceil(NaN) returns NaN (source: supplied source text).

INFERENCE: Passing a numeric string coerces to a number in the division; passing a non-numeric string yields NaN from Math.ceil(NaN), which is NaN (source: supplied source text).

UNKNOWN: Whether callers ever pass zero walk length, negative lengths, NaN or strings cannot be established from a source reading alone (source: supplied source text; no call sites or tests were supplied).

## coilTag

OBSERVATION: coilTag(vesselName, coilNo) builds ini by trimming vesselName, splitting on spaces, mapping each word to its first character or empty string, joining, and uppercasing (source: supplied source text).

OBSERVATION: coilTag returns `${ini}/C${coilNo}` (source: supplied source text).

INFERENCE: Extra spaces inside vesselName produce empty words after split(' '), and each empty word maps to '' via w[0] || '', so they contribute nothing to the initials (source: supplied source text).

INFERENCE: A vesselName of only spaces or an empty string yields ini = '' and the tag becomes '/C' followed by coilNo (source: supplied source text).

INFERENCE: A vesselName with no spaces, such as 'Ashwick', yields ini = 'A' and the tag 'A/C' + coilNo (source: supplied source text).

INFERENCE: A vesselName such as 'Ashwick Ropewalk' yields ini = 'AR' and the tag 'AR/C' + coilNo (source: supplied source text).

INFERENCE: coilNo is interpolated directly into the string with no formatting, rounding or validation, so any value including NaN, Infinity, negative numbers, objects or strings appears verbatim after '/C' (source: supplied source text).

INFERENCE: Passing a non-string vesselName causes vesselName.trim to throw a TypeError because trim is not defined on non-strings (source: supplied source text).

UNKNOWN: Whether callers ever pass invalid vessel names or coil numbers cannot be established from a source reading alone (source: supplied source text; no call sites or tests were supplied).

## Cross-cutting

INFERENCE: All five functions rely on JavaScript's loose comparison and coercion, so non-numeric inputs can pass guards, produce NaN, or throw depending on which operation is reached first (source: supplied source text).

UNKNOWN: The module's package name, version, entry point and consumer expectations cannot be established from the supplied source alone (source: supplied source text; no package metadata or tests were supplied).