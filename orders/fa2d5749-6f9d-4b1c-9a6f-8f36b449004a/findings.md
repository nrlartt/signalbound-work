# Findings

MODE: source-reading only

OBSERVATION: `baumeToSpecificGravity` returns `145 / (145 + baumeDeg)` instead of the heavier-than-water form `145 / (145 - baumeDeg)`. (source: supplied source text)
OBSERVATION: For `baumeDeg = 10`, the supplied implementation returns approximately `0.93548`, while the stated intended formula gives approximately `1.07407`. (source: supplied source text)
INFERENCE: The plus sign in the denominator inverts the expected relationship and can produce values below 1 for positive Baumé readings. (source: OBSERVATION: `baumeToSpecificGravity` returns `145 / (145 + baumeDeg)` instead of the heavier-than-water form `145 / (145 - baumeDeg)`.)
OBSERVATION: `dailyEvapLiters` returns `basinAreaM2 * evapMmPerDay * 1000`. (source: supplied source text)
OBSERVATION: For `basinAreaM2 = 2` and `evapMmPerDay = 3`, the supplied implementation returns `6000`, while the stated intended conversion gives `6`. (source: supplied source text)
INFERENCE: The multiplier should be `1` because one millimetre of water over one square metre is one litre. (source: OBSERVATION: `dailyEvapLiters` returns `basinAreaM2 * evapMmPerDay * 1000`.)
OBSERVATION: `crystallizerStage` tests `salinityGPerL >= 130` before `salinityGPerL >= 260`, so the second branch is unreachable for values of at least 260. (source: supplied source text)
OBSERVATION: For `salinityGPerL = 300`, the supplied implementation returns `"gypsum-precipitate"`, while the intended higher-salinity stage is `"halite-harvest"`. (source: supplied source text)
INFERENCE: The threshold checks must be ordered from highest salinity to lowest salinity. (source: OBSERVATION: `crystallizerStage` tests `salinityGPerL >= 130` before `salinityGPerL >= 260`, so the second branch is unreachable for values of at least 260.)
OBSERVATION: `averageBaume` accumulates with `sum += r` and divides by `readings.length`. (source: supplied source text)
OBSERVATION: For `readings = ["10", "20"]`, JavaScript coercion makes the accumulation string-based, yielding a buggy result of `5010` instead of the intended numeric average `15`. (source: supplied source text)
OBSERVATION: For `readings = []`, the supplied implementation divides by zero and returns `NaN`. (source: supplied source text)
INFERENCE: Numeric strings must be converted before accumulation, and the empty-array case needs an explicit defined result. (source: OBSERVATION: `averageBaume` accumulates with `sum += r` and divides by `readings.length`.)
UNKNOWN: The intended empty-array return value is not stated in the supplied source. (source: supplied source text; no default or guard is present.)
OBSERVATION: `screwPumpFlowLpm` returns `rpm * pitchLitersPerRev * (1 + slipFraction)`. (source: supplied source text)
OBSERVATION: For `rpm = 100`, `pitchLitersPerRev = 10`, and `slipFraction = 0.12`, the supplied implementation returns `1120`, while the intended slip-corrected value is `1080`. (source: supplied source text)
INFERENCE: Slip reduces delivered flow, so the factor must be `(1 - slipFraction)`. (source: OBSERVATION: `screwPumpFlowLpm` returns `rpm * pitchLitersPerRev * (1 + slipFraction)`.)

Corrected implementations:

```javascript
export function baumeToSpecificGravity(baumeDeg) {
  return 145 / (145 - baumeDeg);
}

export function dailyEvapLiters(basinAreaM2, evapMmPerDay) {
  return basinAreaM2 * evapMmPerDay;
}

export function crystallizerStage(salinityGPerL) {
  if (salinityGPerL >= 260) return "halite-harvest";
  if (salinityGPerL >= 130) return "gypsum-precipitate";
  return "warming-basin";
}

export function averageBaume(readings = []) {
  if (readings.length === 0) return 0;
  let sum = 0;
  for (const r of readings) {
    sum += Number(r);
  }
  return sum / readings.length;
}

export function screwPumpFlowLpm(rpm, pitchLitersPerRev, slipFraction = 0.12) {
  return rpm * pitchLitersPerRev * (1 - slipFraction);
}
```