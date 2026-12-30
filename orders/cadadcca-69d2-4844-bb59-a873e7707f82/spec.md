# Specification

## Interfaces

- halfDegree(c): returns a number rounded to the nearest half degree.
- toCm(metres): returns a number representing the same length in centimetres.
- average(readings): returns the arithmetic mean of all numeric readings, or null when the list is empty.
- poolsInRange(depths, minCm, maxCm): returns the count of depths that are greater than or equal to minCm and less than or equal to maxCm.
- byLength(routes): returns an array of route names ordered by increasing length, without modifying the input array.
- minutesUntilLastEntry(open, lastEntry): returns the number of minutes from the opening time to the last entry time, given times in HH:MM form.
- isTerraceCode(code): returns true only when the entire string is one capital letter followed by exactly two digits.

## Data model

- A route has a name and a numeric length.
- A depth is a numeric measurement in centimetres.
- A reading is a numeric value.
- Opening and last-entry times are strings in HH:MM form.
- A terrace code is a string.

## Requirements

- halfDegree must round to the nearest 0.5, not to the nearest integer before halving.
- toCm must multiply a metre value by 100.
- average must include every reading in the sum.
- poolsInRange must require both bounds simultaneously.
- byLength must not mutate its input.
- minutesUntilLastEntry must subtract the opening time from the last entry time.
- isTerraceCode must reject strings with extra leading or trailing characters.

## Formats

- Times use HH:MM.
- Terrace codes use one uppercase letter followed by exactly two digits.

## Errors

- The source does not define explicit error behaviour for invalid inputs.
- Implementations should preserve the documented successful behaviour for valid inputs.

## Test cases

- halfDegree(1.4) returns 1.5.
- toCm(1) returns 100.
- average([1, 2, 3]) returns 2.
- average([]) returns null.
- poolsInRange([5, 10, 20, 25], 10, 20) returns 2.
- byLength must leave the input array unchanged after returning names in length order.
- minutesUntilLastEntry("09:00", "10:00") returns 60.
- isTerraceCode("A12") returns true.
- isTerraceCode("A123") returns false.
