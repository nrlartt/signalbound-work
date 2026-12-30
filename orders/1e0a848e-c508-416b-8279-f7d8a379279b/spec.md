# Specification

## Interfaces

- timeToLand(altitudeM, descentMps): returns a number representing seconds until landing.
- toKmh(mps): returns a number representing speed in kilometres per hour.
- innerDensity(outsideDensity, outsideC, insideC): returns a number representing relative air density.
- allCalm(samples, limit): returns a boolean.
- mostExperienced(pilots): returns a pilot object or null.
- passengerWeight(weights): returns a number representing total weight in kilograms.
- heading(degrees): returns a number representing a normalized compass heading.

## Data model

- A pilot is an object with name and flights fields.
- A wind sample is a numeric value.
- A passenger weight is a number, or null or undefined when unknown.
- A heading is a number in degrees.

## Requirements

- timeToLand shall divide altitude by descent speed for positive values.
- toKmh shall multiply metres per second by 3.6.
- innerDensity shall convert both Celsius inputs to Kelvin before applying the density formula.
- allCalm shall return true only when every numeric sample is strictly below the limit.
- mostExperienced shall return the pilot with the greatest number of flights.
- mostExperienced shall return null when given an empty list.
- mostExperienced shall keep the first pilot when flight counts are tied.
- passengerWeight shall treat a weight of 0 as valid.
- passengerWeight shall replace only null or undefined weights with 80 kg.
- heading shall return a value greater than or equal to 0 and less than 360.

## Formats

No external input or output formats are specified by the supplied material.

## Errors

Error behaviour for invalid, missing, or non-numeric inputs is not specified.

## Test cases

- timeToLand(100, 5) returns 20.
- toKmh(10) returns 36.
- innerDensity(1.2, 20, 30) returns approximately 1.16.
- allCalm([5, 10], 8) returns false.
- allCalm([5, 7], 8) returns true.
- mostExperienced([]) returns null.
- mostExperienced([{name: "A", flights: 2}, {name: "B", flights: 2}]) returns the first pilot.
- passengerWeight([0]) returns 0.
- passengerWeight([null]) returns 80.
- heading(-10) returns 350.
