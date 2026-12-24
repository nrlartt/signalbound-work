# findings

MODE: source-reading only

## Source read

OBSERVATION: The supplied source text defines five exported functions: hydrostaticBar, soundSpeedMs, pingCycles, zoneName and buoyCallsign. (source: supplied source text)

## hydrostaticBar

OBSERVATION: hydrostaticBar(depthM) returns 1.0 when depthM is less than or equal to zero. (source: supplied source text)
OBSERVATION: For positive depthM it computes 1.0 plus depthM times 0.1008, formats that value to two decimal places with toFixed(2), and converts the result back to a Number. (source: supplied source text)
INFERENCE: Negative depths are not rejected or clamped; they are treated as surface pressure and return exactly 1.0. (source: supplied source text)
INFERENCE: Non-numeric depthM values are coerced by the comparison and multiplication operators, so results depend on JavaScript coercion rules and may be NaN. (source: supplied source text)
UNKNOWN: The behaviour for non-finite inputs such as Infinity, -Infinity or NaN cannot be established from the source alone without executing the code. (source: supplied source text; the source does not state the result of arithmetic on non-finite values)

## soundSpeedMs

OBSERVATION: soundSpeedMs(tempC, salinityPsu, depthM) computes 1448.96 plus 4.591 times tempC plus 1.34 times (salinityPsu minus 35) plus 0.0163 times depthM, formats to one decimal place with toFixed(1), and converts back to a Number. (source: supplied source text)
INFERENCE: No input validation or clamping is performed for temperature, salinity or depth; extreme or negative values are accepted and flow directly into the formula. (source: supplied source text)
INFERENCE: Non-numeric inputs are coerced by arithmetic operators and may produce NaN. (source: supplied source text)
UNKNOWN: The exact return value for extreme, negative or non-numeric inputs cannot be established from the source alone without executing the code. (source: supplied source text; the source does not state the result of arithmetic on non-finite or coerced values)

## pingCycles

OBSERVATION: pingCycles(batteryWh, wattsPerPing) returns 0 when either argument is less than zero. (source: supplied source text)
OBSERVATION: Otherwise it returns Math.floor(batteryWh divided by wattsPerPing). (source: supplied source text)
INFERENCE: When wattsPerPing is zero and batteryWh is positive, the division yields Infinity and Math.floor(Infinity) returns Infinity. (source: supplied source text)
INFERENCE: When both arguments are zero, the division yields NaN and Math.floor(NaN) returns NaN. (source: supplied source text)
INFERENCE: Non-numeric inputs are coerced by the comparison and division operators and may produce NaN or Infinity. (source: supplied source text)
UNKNOWN: The exact return value for zero wattsPerPing with positive batteryWh, for both arguments zero, and for non-numeric inputs cannot be established from the source alone without executing the code. (source: supplied source text; the source does not state the result of division by zero or of Math.floor on non-finite values)

## zoneName

OBSERVATION: zoneName(depthM) returns 'hadal' when depthM is greater than or equal to 6000. (source: supplied source text)
OBSERVATION: It returns 'abyssal' when depthM is greater than or equal to 4000 and less than 6000. (source: supplied source text)
OBSERVATION: It returns 'bathyal' when depthM is greater than or equal to 1000 and less than 4000. (source: supplied source text)
OBSERVATION: It returns 'epipelagic' for all remaining depthM values, including negative depths. (source: supplied source text)
INFERENCE: The zone boundaries use greater-than-or-equal comparisons, so exact boundary depths belong to the deeper zone. (source: supplied source text)
INFERENCE: Negative depths are not treated specially and classify as epipelagic. (source: supplied source text)
UNKNOWN: The behaviour for non-numeric or non-finite depthM cannot be established from the source alone without executing the code. (source: supplied source text; the source does not state how comparisons behave with non-numeric or non-finite values)

## buoyCallsign

OBSERVATION: buoyCallsign(basin, arrayNo) trims basin, splits on single space characters, maps each word to its first character or an empty string if the word is empty, joins the characters, converts to upper case, and returns 'KT-' plus the code plus '-' plus arrayNo. (source: supplied source text)
INFERENCE: Multiple consecutive spaces produce empty words, which contribute empty characters, so internal runs of spaces collapse in the output code. (source: supplied source text)
INFERENCE: A basin consisting only of spaces produces an empty code, yielding 'KT--' followed by arrayNo. (source: supplied source text)
INFERENCE: arrayNo is inserted into the string by template interpolation without any formatting, validation or conversion rules visible in the source. (source: supplied source text)
UNKNOWN: The exact output for non-string basin values or non-numeric arrayNo values cannot be established from the source alone without executing the code. (source: supplied source text; the source does not state the result of trim, split or template interpolation on non-string or non-numeric values)

## Cross-function

OBSERVATION: All five functions are exported and have no shared state or dependencies on one another. (source: supplied source text)
UNKNOWN: The module's package context, import map and runtime environment are not described in the supplied source, so module resolution and execution host cannot be established from reading alone. (source: supplied source text; it contains no package metadata or runtime configuration)

## Summary of quirks and pitfalls

OBSERVATION: hydrostaticBar returns 1.0 for negative depths instead of rejecting them. (source: supplied source text)
OBSERVATION: pingCycles(240, 0) returns Infinity because division by zero yields Infinity and Math.floor(Infinity) is Infinity. (source: supplied source text)
OBSERVATION: soundSpeedMs accepts extreme and negative inputs without clamping. (source: supplied source text)
OBSERVATION: buoyCallsign collapses double spaces because split(' ') creates empty words that map to empty characters. (source: supplied source text)
OBSERVATION: zoneName uses greater-than-or-equal boundary inequalities, so exact boundary depths classify as the deeper zone. (source: supplied source text)