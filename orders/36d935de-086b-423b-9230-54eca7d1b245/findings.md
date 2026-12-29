# Findings

MODE: source-reading only

OBSERVATION: mirrorDepthMm returns rainMm - evapMm without clamping negative results to zero (source: supplied source text)
OBSERVATION: The source comment for mirrorDepthMm states that negative depth is returned when evaporation exceeds rain (source: supplied source text)
INFERENCE: For rainMm = 5 and evapMm = 10, the buggy result is -5 mm while the intended result is 0 mm (source: mirrorDepthMm returns rainMm - evapMm without clamping; comment states negative depth is a bug)
INFERENCE: The fix is to return the greater of 0 and rainMm - evapMm (source: comment states clamping to 0 is intended)

OBSERVATION: brineDensityKgM3 returns 1000 + 0.78 * salinityPsu - 0.2 * (tempC - 20) (source: supplied source text)
OBSERVATION: The source comment states the temperature correction has the wrong sign because warmer brine is less dense (source: supplied source text)
INFERENCE: For salinityPsu = 0 and tempC = 30, the buggy result is 998 kg/m3 while the intended result is 1002 kg/m3 (source: formula and stated sign error)
INFERENCE: The fix is to add the temperature correction, giving 1000 + 0.78 * salinityPsu + 0.2 * (tempC - 20) (source: stated sign error)

OBSERVATION: horizonReflectionAngleDeg returns 90 + sunElevationDeg (source: supplied source text)
OBSERVATION: The source comment states the reflection angle should equal the incidence angle measured from the normal (source: supplied source text)
INFERENCE: For sunElevationDeg = 30, the buggy result is 120 degrees while the intended result is 60 degrees (source: formula and stated reflection-angle relationship)
INFERENCE: The fix is to return 90 - sunElevationDeg (source: stated reflection-angle relationship)

OBSERVATION: averageCrustThicknessCm loops with i < samples.length - 1, so it omits the final sample (source: supplied source text)
OBSERVATION: averageCrustThicknessCm returns sum / samples.length (source: supplied source text)
INFERENCE: For samples = [1, 2, 3], the buggy result is 1 cm while the intended result is 2 cm (source: loop bound and division)
INFERENCE: The fix is to loop while i < samples.length (source: stated skipped-last-sample bug)

OBSERVATION: averageCrustThicknessCm has no empty-array guard before division (source: supplied source text)
INFERENCE: For samples = [], the buggy result is NaN while the intended result is unspecified by the source (source: division by zero and absence of stated empty-array behaviour)
INFERENCE: The fix is to return 0 or another explicitly chosen value for an empty array (source: stated division-by-zero defect)

OBSERVATION: lithiumYieldKg returns brineM3 * lithiumMgL * recoveryFraction (source: supplied source text)
OBSERVATION: The source comment states mg/L times m3 gives grams, not kilograms, and that /1000 is missing (source: supplied source text)
INFERENCE: For brineM3 = 1, lithiumMgL = 1000, and recoveryFraction = 0.45, the buggy result is 450 while the intended result is 0.45 kg (source: formula and stated unit conversion)
INFERENCE: The fix is to divide the product by 1000 (source: stated missing /1000)

UNKNOWN: Input validation, numeric range constraints, rounding, and empty-array return policy are not specified in the supplied source (source: supplied source text, which contains only the five functions and defect comments)
UNKNOWN: The exact intended empty-array result for averageCrustThicknessCm is not stated (source: supplied source text, which only identifies division by zero as a defect)