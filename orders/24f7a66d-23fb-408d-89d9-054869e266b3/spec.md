# Specification

## Interfaces

- steamQuality(enthalpyKjKg, hfKjKg, hgKjKg) returns a number in the range [0, 1].
- separatorEfficiency(steamFlowKgS, totalFlowKgS) returns a number representing the ratio of steam flow to total flow.
- kelvinToCelsius(kelvin) returns a number in degrees Celsius.

## Data model

- Enthalpy, saturated-liquid enthalpy, and saturated-vapor enthalpy are numbers in kJ/kg.
- Steam flow and total flow are numbers in kg/s.
- Temperature input is a number in kelvin and output is a number in degrees Celsius.

## Requirements

- steamQuality must compute the dryness fraction as (enthalpyKjKg - hfKjKg) / (hgKjKg - hfKjKg).
- steamQuality must clamp results below 0 to 0.
- steamQuality must clamp results above 1 to 1.
- steamQuality must return values already within [0, 1] unchanged.
- separatorEfficiency must compute steamFlowKgS divided by totalFlowKgS.
- kelvinToCelsius must compute kelvin minus 273.15.

## Formats

- Inputs and outputs are plain numeric values.
- No serialization, persistence, or external format is specified.

## Errors

- Division by zero in steamQuality when hgKjKg equals hfKjKg is an open question; behavior is unspecified.
- Division by zero in separatorEfficiency when totalFlowKgS equals zero is an open question; behavior is unspecified.
- Negative or otherwise invalid flow or enthalpy inputs are not specified.

## Test cases

- steamQuality(-100, 50, 200) returns 0.
- steamQuality(100, 50, 200) returns 1/3.
- steamQuality(300, 50, 200) returns 1.
- steamQuality(50, 50, 200) returns 0.
- steamQuality(200, 50, 200) returns 1.
- separatorEfficiency(5, 10) returns 0.5.
- kelvinToCelsius(273.15) returns 0.
- kelvinToCelsius(373.15) returns 100.
