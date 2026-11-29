# Specification

## Interfaces

parseMoisture accepts one argument and returns a number or throws an error.

grade accepts one argument and returns a string or throws an error.

frameYield accepts one required argument and one optional argument and returns a number or throws an error.

## Data model

Grades are defined by a name and a maximum moisture value expressed in tenths of a percent.

The grade table contains three entries ordered from strictest to loosest.

## Requirements

parseMoisture must accept only a string containing one or two digits, a decimal point, and exactly one digit after the decimal point.

parseMoisture must remove the decimal point and return the resulting numeric value.

parseMoisture must throw an error with the message bad reading for any input that is not a string or does not match the required pattern.

grade must accept only a non-negative integer.

grade must throw an error with the message bad reading for any input that is not an integer or is negative.

grade must return A for values up to and including 175.

grade must return B for values greater than 175 and up to and including 185.

grade must return C for values greater than 185 and up to and including 200.

grade must return reject for values greater than 200.

frameYield must accept an integer number of full frames between 0 and 40 inclusive.

frameYield must accept an optional integer grams per frame greater than 0, defaulting to 2200 when omitted.

frameYield must throw an error with the message bad frames for any frame count that is not an integer or is outside the allowed range.

frameYield must throw an error with the message bad weight for any grams per frame value that is not an integer or is not greater than 0.

frameYield must return the rounded result of frames multiplied by grams per frame multiplied by 9 divided by 10.

The thresholds used by grade are local to this module and must not be compared with any official honey grading standard.

## Formats

Input to parseMoisture is a decimal string with exactly one fractional digit.

Output of parseMoisture is an integer number representing tenths of a percent.

Input to grade is an integer.

Output of grade is one of the strings A, B, C, or reject.

Input to frameYield is an integer frame count and an optional integer weight.

Output of frameYield is an integer.

## Errors

parseMoisture throws bad reading for invalid input.

grade throws bad reading for invalid input.

frameYield throws bad frames for invalid frame count.

frameYield throws bad weight for invalid weight.

## Test cases

parseMoisture with 17.5 returns 175.

parseMoisture with 9.0 returns 90.

parseMoisture with 17.50 throws bad reading.

parseMoisture with 17 throws bad reading.

parseMoisture with  17.5 throws bad reading.

parseMoisture with 17.5 as a number throws bad reading.

grade with 175 returns A.

grade with 176 returns B.

grade with 185 returns B.

grade with 200 returns C.

grade with 201 returns reject.

grade with 0 returns A.

grade with 17.5 throws bad reading.

grade with -1 throws bad reading.

frameYield with 0 returns 0.

frameYield with 10 returns 19800.

frameYield with 3 returns 5940.

frameYield with 40 returns 79200.

frameYield with 41 throws bad frames.

frameYield with -1 throws bad frames.

frameYield with 1 and 0 throws bad weight.

frameYield with 1 and 1001 returns 901.