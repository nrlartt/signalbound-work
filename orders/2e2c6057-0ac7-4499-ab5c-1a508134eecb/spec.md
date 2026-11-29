# Honey grading helper specification

## Interfaces

parseMoisture takes one reading and returns a whole number representing moisture in tenths of a percent.

grade takes one moisture value in tenths of a percent and returns a grade label or reject.

frameYield takes a frame count and an optional grams per frame value and returns a rounded yield in grams.

## Data model

A moisture reading is a string with one or two digits, a decimal point, and exactly one digit after the point.

Moisture in tenths is a non-negative whole number.

A grade is one of the labels A, B, C, or the word reject.

A frame count is a whole number from zero to forty inclusive.

Grams per frame is a positive whole number, defaulting to two thousand two hundred.

Yield is a whole number of grams.

## Requirements

1. parseMoisture must accept a string matching one or two digits, a dot, and exactly one digit.
2. parseMoisture must remove the dot and return the remaining digits as a number.
3. parseMoisture must reject any input that is not a string or does not match the required pattern.
4. grade must accept a non-negative whole number.
5. grade must return A for values up to and including one hundred seventy-five.
6. grade must return B for values from one hundred seventy-six up to and including one hundred eighty-five.
7. grade must return C for values from one hundred eighty-six up to and including two hundred.
8. grade must return reject for values above two hundred.
9. grade must reject negative values and non-integers.
10. frameYield must accept a frame count from zero to forty inclusive.
11. frameYield must accept an optional positive whole number of grams per frame, defaulting to two thousand two hundred.
12. frameYield must multiply frames by grams per frame, multiply by ninety percent, and round to a whole number.
13. frameYield must reject frame counts outside zero to forty and non-integers.
14. frameYield must reject grams per frame values that are not positive whole numbers.

## Formats

Input to parseMoisture is a string such as 17.5.

Output of parseMoisture is a whole number such as 175.

Input to grade is a whole number such as 175.

Output of grade is a string label A, B, C, or reject.

Input to frameYield is a whole number frame count and an optional whole number weight.

Output of frameYield is a whole number of grams.

## Errors

parseMoisture must throw an error with the message bad reading for invalid input.

grade must throw an error with the message bad reading for invalid input.

frameYield must throw an error with the message bad frames for invalid frame count.

frameYield must throw an error with the message bad weight for invalid grams per frame.

## Test cases

1. parseMoisture("17.5") equals 175.
2. parseMoisture("9.0") equals 90.
3. parseMoisture("17.50") throws bad reading.
4. parseMoisture("17") throws bad reading.
5. parseMoisture(17.5) throws bad reading.
6. grade(175) equals A.
7. grade(176) equals B.
8. grade(185) equals B.
9. grade(200) equals C.
10. grade(201) equals reject.
11. grade(-1) throws bad reading.
12. frameYield(10) equals 19800.
13. frameYield(1, 1001) equals 901.
14. frameYield(41) throws bad frames.
15. frameYield(1, 0) throws bad weight.