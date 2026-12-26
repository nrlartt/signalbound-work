# Ascent Physics Behaviour Specification

## Interfaces

- burstAltitudeKm(ascentRateMs, flightMinutes) returns a number representing altitude in kilometres.
- pressureHpaAtAltitude(altKm, seaLevelHpa = 1013.25, scaleHeightKm = 7.4) returns a number representing pressure in hPa.
- isOzoneDepleted(dobsonUnits, thresholdDu = 220) returns a boolean.

## Data model

- ascentRateMs is a numeric ascent rate in metres per second.
- flightMinutes is a numeric duration in minutes.
- altKm is a numeric altitude in kilometres.
- seaLevelHpa is a numeric pressure in hPa, defaulting to 1013.25.
- scaleHeightKm is a numeric scale height in kilometres, defaulting to 7.4.
- dobsonUnits is a numeric ozone measurement in Dobson units.
- thresholdDu is a numeric depletion threshold in Dobson units, defaulting to 220.

## Requirements

- burstAltitudeKm must convert flightMinutes to seconds before multiplying by ascentRateMs and dividing by 1000.
- pressureHpaAtAltitude must decrease as altitude increases for positive scale height.
- pressureHpaAtAltitude must use an exponential decay of altitude divided by scale height.
- isOzoneDepleted must return true when dobsonUnits is less than thresholdDu.
- isOzoneDepleted must return false when dobsonUnits is greater than or equal to thresholdDu.

## Formats

- No file, stream, or serialisation format is specified by the source.

## Errors

- The source does not specify explicit error handling for invalid, missing, or non-finite inputs.
- An implementation may reject invalid numeric inputs, but the exact error behaviour is an open question.

## Test cases

- burstAltitudeKm(5, 10) returns 3.
- burstAltitudeKm(0, 10) returns 0.
- pressureHpaAtAltitude(0, 1013.25, 7.4) returns 1013.25.
- pressureHpaAtAltitude(7.4, 1013.25, 7.4) returns approximately 372.6.
- isOzoneDepleted(200, 220) returns true.
- isOzoneDepleted(220, 220) returns false.
- isOzoneDepleted(250, 220) returns false.
