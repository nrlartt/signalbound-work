# Specification

## Interfaces

The module exports five functions.

ropeMassKg takes lengthM, diameterMm and fibre and returns a number.

breakingLoadKn takes diameterMm and returns a number.

twistGrade takes turnsPerM and returns a string.

walkPasses takes strandLenM and walkLenM and returns a number.

coilTag takes vesselName and coilNo and returns a string.

## Data model

lengthM is rope length in metres.

diameterMm is rope diameter in millimetres.

fibre is a fibre name string.

turnsPerM is twist turns per metre.

strandLenM is strand length in metres.

walkLenM is walk length in metres.

vesselName is the name of the vessel.

coilNo is the coil identifier.

## Requirements

ropeMassKg returns 0 when lengthM is zero or negative, or when diameterMm is zero or negative.

ropeMassKg uses 0.00062 for fibre exactly equal to 'hemp', 0.00058 for fibre exactly equal to 'manila', and 0.00066 for every other fibre value.

ropeMassKg computes lengthM times diameterMm squared times the fibre coefficient, rounds the product to two decimal places, and returns that rounded number.

breakingLoadKn returns 0 when diameterMm is zero or negative.

breakingLoadKn returns the nearest integer to diameterMm squared times 0.052 otherwise.

twistGrade returns 'hard-laid' when turnsPerM is 40 or greater.

twistGrade returns 'common-laid' when turnsPerM is 22 or greater but less than 40.

twistGrade returns 'soft-laid' when turnsPerM is less than 22.

walkPasses returns 0 when strandLenM is negative or walkLenM is negative.

walkPasses returns the ceiling of strandLenM divided by walkLenM otherwise.

walkPasses with a zero walk length and a positive strand length returns Infinity.

walkPasses with zero strand length and zero walk length returns NaN.

coilTag trims vesselName, splits on spaces, takes the first character of each word, joins them, uppercases the result, and appends '/C' followed by coilNo.

coilTag treats empty words from multiple spaces as contributing no character.

coilTag with an empty or whitespace-only vesselName returns '/C' followed by coilNo.

coilTag inserts coilNo into the tag text without rounding, validation or type restriction.

## Formats

ropeMassKg returns a JavaScript number rounded to two decimal places.

breakingLoadKn returns a JavaScript integer.

twistGrade returns one of the strings 'hard-laid', 'common-laid' or 'soft-laid'.

walkPasses returns a JavaScript number, possibly Infinity or NaN.

coilTag returns a string of the form initials followed by '/C' followed by the coil number text.

## Errors

No function throws for out-of-range numeric inputs by design; invalid types may produce NaN, Infinity or a TypeError depending on the function and the argument.

coilTag throws a TypeError if vesselName is not a string because trim is called on it.

ropeMassKg throws a TypeError if lengthM or diameterMm is a non-numeric string because toFixed is called on NaN.

## Test cases

ropeMassKg with positive length, positive diameter and 'hemp' returns the product rounded to two decimals.

ropeMassKg with positive length, positive diameter and 'manila' returns the product using 0.00058 rounded to two decimals.

ropeMassKg with positive length, positive diameter and any other fibre returns the product using 0.00066 rounded to two decimals.

ropeMassKg with zero or negative length returns 0.

ropeMassKg with zero or negative diameter returns 0.

breakingLoadKn with positive diameter returns the rounded square times 0.052.

breakingLoadKn with zero or negative diameter returns 0.

twistGrade with 40 or more returns 'hard-laid'.

twistGrade with 22 up to 39 returns 'common-laid'.

twistGrade with less than 22 returns 'soft-laid'.

walkPasses with positive strand and positive walk returns the ceiling of the division.

walkPasses with negative strand returns 0.

walkPasses with negative walk returns 0.

walkPasses with 500 strand and 0 walk returns Infinity.

walkPasses with 0 strand and 0 walk returns NaN.

coilTag with 'Ashwick Ropewalk' and 3 returns 'AR/C3'.

coilTag with 'Ashwick' and 3 returns 'A/C3'.

coilTag with extra spaces returns initials ignoring the gaps.

coilTag with an empty vessel name returns '/C' followed by the coil number.