# Specification

## Interfaces

- mirrorDepthMm(rainMm, evapMm): returns a non-negative depth in millimetres.
- brineDensityKgM3(salinityPsu, tempC): returns brine density in kilograms per cubic metre.
- horizonReflectionAngleDeg(sunElevationDeg): returns a reflection angle in degrees.
- averageCrustThicknessCm(samples = []): returns an average crust thickness in centimetres.
- lithiumYieldKg(brineM3, lithiumMgL, recoveryFraction = 0.45): returns lithium yield in kilograms.

## Data model

- rainMm, evapMm, and mirror depth are numeric millimetre values.
- salinityPsu is numeric salinity in practical salinity units.
- tempC is numeric temperature in degrees Celsius.
- sunElevationDeg is numeric solar elevation in degrees.
- samples is an array of numeric crust thickness values in centimetres.
- brineM3 is numeric brine volume in cubic metres.
- lithiumMgL is numeric lithium concentration in milligrams per litre.
- recoveryFraction is a numeric fraction with default 0.45.

## Requirements

- mirrorDepthMm must return 0 when evaporation exceeds rain.
- mirrorDepthMm must return rainMm - evapMm when that value is non-negative.
- brineDensityKgM3 must increase density with salinity using 0.78 kg/m3 per PSU.
- brineDensityKgM3 must decrease density as temperature increases relative to 20 degrees Celsius.
- horizonReflectionAngleDeg must return the incidence angle measured from the normal.
- averageCrustThicknessCm must include every supplied sample in the average.
- averageCrustThicknessCm must define behaviour for an empty sample array.
- lithiumYieldKg must convert milligrams to kilograms.
- lithiumYieldKg must apply the recovery fraction to the converted mass.

## Formats

- All numeric inputs and outputs are plain numbers.
- samples is an ordered array of numbers.
- No units are embedded in returned values; units are defined by each function name and documented parameter.

## Errors

- Empty input to averageCrustThicknessCm must not produce NaN or an unhandled division by zero.
- Negative mirror depth must not be returned.
- Unit conversion errors in lithiumYieldKg must not inflate the result by a factor of 1000.

## Test cases

- mirrorDepthMm(5, 10) returns 0.
- mirrorDepthMm(10, 5) returns 5.
- brineDensityKgM3(0, 30) returns 1002.
- brineDensityKgM3(0, 10) returns 998.
- horizonReflectionAngleDeg(30) returns 60.
- averageCrustThicknessCm([1, 2, 3]) returns 2.
- averageCrustThicknessCm([]) returns a defined non-NaN value.
- lithiumYieldKg(1, 1000, 0.45) returns 0.45.