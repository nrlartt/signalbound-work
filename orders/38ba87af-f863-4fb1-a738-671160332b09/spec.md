# Specification

## Interfaces

- `submergedSteps(depthCm, riserCm)` returns the number of fully submerged whole steps.
- `shaftLitres(radiusM, depthM)` returns litres held by a cylindrical shaft.
- `coolingPerLanding(topC, bottomC, landings)` returns the mean temperature drop in degrees.
- `groupsNeeded(visitors, size)` returns the number of tour groups required.
- `orderedTours(starts)` returns a new array of tour start times in minutes after midnight, earliest first.
- `unsafeCount(readings, lo, hi)` returns the count of readings outside the inclusive range `[lo, hi]`.

## Data model

- Depths, risers, radius, and water depth are numeric measurements.
- Temperatures are numeric values in degrees.
- Tour start times are numbers representing minutes after midnight.
- Readings, bounds, visitor counts, group sizes, and landing counts are numbers.
- Arrays of start times and readings are ordered collections of numbers.

## Requirements

- `submergedSteps` must use whole-step floor division, not rounding.
- `shaftLitres` must calculate cylinder volume as pi times radius squared times depth, then convert cubic metres to litres using 1000 litres per cubic metre.
- `coolingPerLanding` must calculate the drop from top to bottom as top temperature minus bottom temperature, divided by the number of landings.
- `groupsNeeded` must return the smallest number of groups such that no group exceeds the given size.
- `orderedTours` must not modify its input array.
- `orderedTours` must return a new array sorted in ascending numeric order.
- `unsafeCount` must count readings strictly below `lo` or strictly above `hi`.

## Formats

- Inputs and outputs are plain numbers and arrays of numbers.
- No special serialization format is specified.

## Errors

- Behaviour for zero or negative divisors, group sizes, or landing counts is not specified by the available material.
- Behaviour for non-numeric or malformed inputs is not specified by the available material.

## Test cases

- `submergedSteps(11, 3)` returns 3.
- `shaftLitres(1, 1)` returns approximately 3141.59.
- `coolingPerLanding(20, 10, 2)` returns 5.
- `groupsNeeded(10, 3)` returns 4.
- `orderedTours([10, 2])` returns `[2, 10]` and leaves the input as `[10, 2]`.
- `unsafeCount([0, 5, 10], 2, 8)` returns 2.