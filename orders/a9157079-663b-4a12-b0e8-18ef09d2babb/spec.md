# Specification

## Interfaces

- echoDistanceMeters(roundTripMs, speedOfSoundMs = 340) returns a distance in meters.
- calciteSaturationIndex(caMgL, hco3MgL, equilibriumProduct = 4800) returns a dimensionless saturation index.
- siphonDischargeM3s(widthM, depthM, velocityMs) returns a discharge in cubic meters per second.
- peakBatFrequencyKhz(calls = []) returns a frequency in kilohertz.
- classifyTurbidityNtu(ntu) returns one of the turbidity category strings.

## Data model

- A bat call is an object containing a numeric freqKhz value.
- calls is an array of bat calls.
- Turbidity categories are "clear-karst", "cloudy", and "flood-silt".

## Requirements

- echoDistanceMeters shall convert round-trip milliseconds to seconds, multiply by the speed of sound, and divide by two to obtain one-way distance.
- calciteSaturationIndex shall use base-10 logarithm of the ratio of the calcium and bicarbonate product to the equilibrium product.
- siphonDischargeM3s shall multiply width, depth, and velocity.
- peakBatFrequencyKhz shall inspect every supplied call exactly once and return the greatest freqKhz value.
- peakBatFrequencyKhz shall return 0 when no calls are supplied.
- classifyTurbidityNtu shall classify values at or above 25 as flood-silt.
- classifyTurbidityNtu shall classify values from 5 up to but not including 25 as cloudy.
- classifyTurbidityNtu shall classify values below 5 as clear-karst.

## Formats

- Inputs are numeric values in the stated units.
- roundTripMs is in milliseconds.
- speedOfSoundMs is in meters per second.
- caMgL and hco3MgL are in milligrams per liter.
- equilibriumProduct is in the same squared concentration units as the calcium and bicarbonate product.
- widthM and depthM are in meters.
- velocityMs is in meters per second.
- freqKhz is in kilohertz.
- ntu is in nephelometric turbidity units.

## Errors

- peakBatFrequencyKhz must not access an element beyond the final supplied call.
- The source does not specify behavior for missing, null, non-numeric, or non-finite inputs; such handling is an open question.

## Test cases

- echoDistanceMeters(1000, 340) returns 170.
- calciteSaturationIndex(100, 100, 4800) returns approximately 0.3188.
- siphonDischargeM3s(2, 3, 4) returns 24.
- peakBatFrequencyKhz([]) returns 0.
- peakBatFrequencyKhz([{freqKhz: 40}, {freqKhz: 80}]) returns 80.
- classifyTurbidityNtu(30) returns "flood-silt".
- classifyTurbidityNtu(10) returns "cloudy".
- classifyTurbidityNtu(2) returns "clear-karst".