# Findings

MODE: source-reading only

OBSERVATION: dewpointSpreadC computes gamma as (a * tempC) / (b + tempC) - Math.log(relHumidityPct / 100). (source: supplied source text)
OBSERVATION: The comment in dewpointSpreadC states the subtraction is BUG 1 and that addition is intended. (source: supplied source text)
INFERENCE: The intended gamma formula is (a * tempC) / (b + tempC) + Math.log(relHumidityPct / 100). (source: supplied source text)
OBSERVATION: dailyFogYieldLiters loops with i <= panels.length. (source: supplied source text)
OBSERVATION: The comment states this off-by-one accesses panels[panels.length] and throws TypeError. (source: supplied source text)
OBSERVATION: dailyFogYieldLiters accumulates p.areaM2 * windMs * p.shadeCoef * 0.42. (source: supplied source text)
OBSERVATION: The comment states multiplication should use shade efficiency 4 * s * (1 - s) rather than shadeCoef. (source: supplied source text)
UNKNOWN: The source does not define what s represents or how it is obtained from a panel. (source: supplied source text; no additional definition present)
OBSERVATION: headLossMeters returns frictionFactor * (lengthM / (diameterM ** 2)) * ((velocityMs ** 2) / (2 * g)). (source: supplied source text)
OBSERVATION: The comment states Darcy-Weisbach requires division by diameterM, not diameterM squared. (source: supplied source text)
OBSERVATION: allocateTerraces pushes Math.min(rem, q) for each quota but never updates rem. (source: supplied source text)
OBSERVATION: The comment states rem must be reduced by grant to avoid over-allocation. (source: supplied source text)
UNKNOWN: The source does not specify behavior for negative inputs, zero inputs, empty panels, or quotas after water is exhausted. (source: supplied source text; no validation or edge-case handling present)
