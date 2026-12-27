# Specification

## Interfaces

The module exposes five pure functions:

- Convert a Baumé degree to specific gravity for liquids heavier than water.
- Convert basin area and daily evaporation depth to evaporated litres.
- Classify a brine salinity into a crystallizer stage.
- Average a collection of Baumé readings.
- Calculate screw-pump flow from rotational speed, pitch, and slip.

## Data model

- Baumé degree: number.
- Basin area: number in square metres.
- Evaporation depth: number in millimetres per day.
- Salinity: number in grams per litre.
- Baumé readings: array of numbers or numeric strings.
- Rotational speed: number in revolutions per minute.
- Pitch: number in litres per revolution.
- Slip fraction: number, defaulting to 0.12.

## Requirements

- Specific gravity must equal 145 divided by (145 minus the Baumé degree).
- Evaporated volume must equal basin area multiplied by evaporation depth in millimetres, with one millimetre over one square metre equal to one litre.
- Stage classification must use non-overlapping thresholds ordered from highest to lowest salinity: at least 260 grams per litre returns halite harvest; at least 130 but less than 260 returns gypsum precipitate; below 130 returns warming basin.
- Average Baumé must convert each reading to a number before summation.
- Average Baumé must define a result for an empty input; this specification uses zero, while noting the original intended empty result is unknown.
- Screw-pump flow must equal rotational speed times pitch times (1 minus slip fraction).

## Formats

- Inputs are JavaScript numbers or numeric strings where stated.
- Outputs are numbers or one of the stage strings: warming-basin, gypsum-precipitate, halite-harvest.

## Errors

- Division by zero in specific gravity occurs when the Baumé degree equals 145.
- Division by zero in averaging is avoided by the empty-input rule.
- Non-numeric readings that cannot be converted to numbers produce invalid numeric results.

## Test cases

- Specific gravity for 10 degrees is approximately 1.07407.
- Evaporation for 2 square metres and 3 millimetres per day is 6 litres.
- Salinity 300 grams per litre returns halite-harvest.
- Salinity 200 grams per litre returns gypsum-precipitate.
- Salinity 100 grams per litre returns warming-basin.
- Average of ["10", "20"] is 15.
- Average of an empty array is 0.
- Pump flow for 100 rpm, 10 litres per revolution, and 0.12 slip is 1080 litres per minute.