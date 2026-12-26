MODE: source-reading only

# Findings

## burstAltitudeKm
OBSERVATION: burstAltitudeKm returns (ascentRateMs * flightMinutes) / 1000. (source: supplied source text)
OBSERVATION: The comment in burstAltitudeKm states the intended formula is ascentRateMs * (flightMinutes * 60) / 1000. (source: supplied source text)
INFERENCE: burstAltitudeKm omits the minutes-to-seconds conversion, so its result is 60 times too small. (source: supplied source text)
OBSERVATION: For burstAltitudeKm with ascentRateMs 5 and flightMinutes 10, the source logic returns 0.05 km, while the commented formula gives 3 km. (source: supplied source text)
INFERENCE: Minimal fix is to multiply flightMinutes by 60 before dividing by 1000, matching the stated formula. (source: supplied source text)

## pressureHpaAtAltitude
OBSERVATION: pressureHpaAtAltitude returns seaLevelHpa * Math.exp(altKm / scaleHeightKm). (source: supplied source text)
OBSERVATION: The comment in pressureHpaAtAltitude states the intended barometric formula is P = P0 * exp(-altKm / scaleHeightKm). (source: supplied source text)
INFERENCE: pressureHpaAtAltitude uses the wrong exponential sign, so pressure increases with altitude instead of decreasing. (source: supplied source text)
OBSERVATION: For pressureHpaAtAltitude with altKm 7.4, seaLevelHpa 1013.25, and scaleHeightKm 7.4, the source logic returns approximately 2754.3 hPa, while the commented formula gives approximately 372.6 hPa. (source: supplied source text)
INFERENCE: Minimal fix is to negate the exponent so altitude is divided by scale height with a minus sign. (source: supplied source text)

## isOzoneDepleted
OBSERVATION: isOzoneDepleted returns dobsonUnits > thresholdDu. (source: supplied source text)
OBSERVATION: The comment in isOzoneDepleted states depletion occurs when dobsonUnits < thresholdDu. (source: supplied source text)
INFERENCE: isOzoneDepleted inverts the Dobson threshold comparison. (source: supplied source text)
OBSERVATION: For isOzoneDepleted with dobsonUnits 200 and thresholdDu 220, the source logic returns false, while the commented rule gives true. (source: supplied source text)
OBSERVATION: For isOzoneDepleted with dobsonUnits 250 and thresholdDu 220, the source logic returns true, while the commented rule gives false. (source: supplied source text)
INFERENCE: Minimal fix is to compare using less-than so depletion is reported when Dobson units are below the threshold. (source: supplied source text)

## Unknowns
UNKNOWN: The source does not define validation, coercion, or error behaviour for non-finite, negative, or missing arguments. (source: supplied source text; no validation logic is present)
UNKNOWN: The source does not specify whether the functions are intended to be pure or to mutate inputs. (source: supplied source text; no side effects are visible, but no contract is stated)
