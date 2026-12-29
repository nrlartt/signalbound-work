# Specification

## Interfaces

- divideFlow(totalFlow, isFlood) returns an object with inner and outer numeric flow values in cubic metres per second.
- gabionSection(diameterM) returns a numeric area in square metres.
- minutesToFill(volumeM3, flowM3s) returns a numeric duration in minutes.
- peakStage(readings) returns a numeric highest stage.
- sustainedFlood(samples, limit, hours) returns a boolean.
- groupByVillage(gauges) returns an object mapping village names to arrays of gauges.

## Data model

- A flow result has inner and outer numeric properties.
- A gauge has a village property used for grouping.
- Readings and samples are lists of numeric stage values.
- Village groups are arrays of gauges.

## Requirements

- divideFlow must conserve total flow: inner plus outer must equal totalFlow.
- In dry conditions, 60% of total flow must go inward and 40% outward.
- In flood conditions, 40% of total flow must go inward and 60% outward.
- gabionSection must return the area of a circle with the given diameter.
- minutesToFill must return the time in minutes required to move the given volume through the given flow.
- peakStage must return the maximum numeric stage, including negative values and fractional values.
- sustainedFlood must return true only when at least the requested number of consecutive samples are strictly greater than the limit.
- A sample not strictly greater than the limit must reset the consecutive count.
- groupByVillage must include every input gauge in the array for its village.
- Gauges from different villages must not be mixed into the same group.

## Formats

- Flow values are numeric quantities in cubic metres per second.
- Diameter is a numeric length in metres.
- Area is a numeric quantity in square metres.
- Volume is a numeric quantity in cubic metres.
- Flow rate is a numeric quantity in cubic metres per second.
- Duration is a numeric quantity in minutes.
- Stage values are numeric readings.
- Village names are used as object keys.

## Errors

- Behaviour for zero or negative flow rates is not specified by the available material.
- Behaviour for empty reading or sample lists is not specified by the available material.
- Behaviour for missing village values is not specified by the available material.
- Behaviour for non-numeric inputs is not specified by the available material.

## Test cases

- divideFlow(100, false) returns inner 60 and outer 40.
- divideFlow(100, true) returns inner 40 and outer 60.
- divideFlow(100, false) has inner plus outer equal to 100.
- gabionSection(2) returns the area of a circle of diameter 2.
- minutesToFill(3600, 1) returns 60.
- peakStage([1.9, 2.1]) returns 2.1.
- peakStage([-3, -1]) returns -1.
- sustainedFlood([5, 1, 5], 4, 2) returns false.
- sustainedFlood([5, 5, 1], 4, 2) returns true.
- groupByVillage with two gauges in the same village returns both gauges in that village's array.