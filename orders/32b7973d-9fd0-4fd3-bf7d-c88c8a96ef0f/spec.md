# specification

## Interfaces

The module exports five functions. Each function takes the listed arguments and returns a value; none of the functions modify their inputs or share mutable state.

hydrostaticBar takes one argument, depthM, and returns a number.

soundSpeedMs takes three arguments, tempC, salinityPsu and depthM, and returns a number.

pingCycles takes two arguments, batteryWh and wattsPerPing, and returns a number.

zoneName takes one argument, depthM, and returns a string.

buoyCallsign takes two arguments, basin and arrayNo, and returns a string.

## Data model

All numeric arguments and return values are JavaScript numbers. The zoneName return value is one of four fixed strings: epipelagic, bathyal, abyssal or hadal. The buoyCallsign return value has the fixed prefix KT-, a derived uppercase code, a hyphen, and the arrayNo argument interpolated as a string.

## Requirements

hydrostaticBar: when depthM is zero or negative, return 1.0. When depthM is positive, compute one plus depthM multiplied by zero point one zero zero eight, round the result to two decimal places using half-up rounding as implemented by Number.prototype.toFixed(2), and return the resulting number.

soundSpeedMs: compute one thousand four hundred forty-eight point nine six plus four point five nine one times tempC plus one point three four times (salinityPsu minus thirty-five) plus zero point zero one six three times depthM, round the result to one decimal place using half-up rounding as implemented by Number.prototype.toFixed(1), and return the resulting number.

pingCycles: when batteryWh is less than zero or wattsPerPing is less than zero, return zero. Otherwise return the largest integer less than or equal to batteryWh divided by wattsPerPing. Division by zero follows the host number semantics: a positive dividend yields Infinity, and zero divided by zero yields NaN.

zoneName: when depthM is greater than or equal to six thousand, return hadal. When depthM is greater than or equal to four thousand, return abyssal. When depthM is greater than or equal to one thousand, return bathyal. Otherwise return epipelagic. Negative depths return epipelagic.

buoyCallsign: trim leading and trailing whitespace from basin, split the remainder on every single space character, take the first character of each resulting segment or an empty string when the segment is empty, join those characters, convert to upper case, and return KT- followed by the code followed by - followed by arrayNo converted to a string by template interpolation.

## Formats

Numeric results are plain JavaScript numbers produced by Number() applied to a fixed-precision string, so trailing zeros after the decimal point are dropped when the value is converted back to a number. The callsign format is literally KT-, then zero or more uppercase letters, then -, then the string form of arrayNo.

## Errors

No function throws an explicit error for invalid input. Negative or zero values are handled by the rules above. Non-numeric inputs are subject to the host language's coercion rules and may produce NaN or Infinity; the source does not define additional validation or error messages.

## Test cases

hydrostaticBar of zero returns 1.0.

hydrostaticBar of negative one hundred returns 1.0.

hydrostaticBar of ten returns one point one zero as a number.

soundSpeedMs of ten degrees Celsius, thirty-five PSU and zero depth returns one thousand five hundred thirty-four point eight seven as a number.

soundSpeedMs of zero degrees Celsius, zero PSU and zero depth returns one thousand four hundred three point three one as a number.

pingCycles of two hundred forty watt-hours and ten watts per ping returns twenty-four.

pingCycles of negative ten watt-hours and ten watts per ping returns zero.

pingCycles of ten watt-hours and negative five watts per ping returns zero.

pingCycles of two hundred forty watt-hours and zero watts per ping returns Infinity.

pingCycles of zero watt-hours and zero watts per ping returns NaN.

zoneName of zero returns epipelagic.

zoneName of nine hundred ninety-nine returns epipelagic.

zoneName of one thousand returns bathyal.

zoneName of three thousand nine hundred ninety-nine returns bathyal.

zoneName of four thousand returns abyssal.

zoneName of five thousand nine hundred ninety-nine returns abyssal.

zoneName of six thousand returns hadal.

zoneName of negative one hundred returns epipelagic.

buoyCallsign of 'North Atlantic' and one returns KT-NA-1.

buoyCallsign of 'South  Pacific' and two returns KT-SP-2.

buoyCallsign of '   ' and three returns KT--3.

buoyCallsign of 'Arctic' and zero returns KT-A-0.