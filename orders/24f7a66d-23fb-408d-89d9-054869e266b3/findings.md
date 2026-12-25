# Findings

MODE: source-reading only

OBSERVATION: steamQuality computes raw as (enthalpyKjKg + hfKjKg) / (hgKjKg - hfKjKg). (source: supplied source text)
OBSERVATION: The comment in steamQuality states the dryness fraction is (h - hf) / (hg - hf). (source: supplied source text)
INFERENCE: steamQuality has a formula sign error because it adds hfKjKg instead of subtracting it. (source: the two observations above)
OBSERVATION: steamQuality returns 1 when raw < 0 and returns 0 when raw > 1. (source: supplied source text)
INFERENCE: steamQuality has inverted clamping; a value below 0 should clamp to 0 and a value above 1 should clamp to 1. (source: the observation above and the comment stating clamping to [0, 1])
OBSERVATION: For enthalpyKjKg = -100, hfKjKg = 50, hgKjKg = 200, raw is -0.333..., so the function returns 1. (source: supplied source text)
INFERENCE: The expected clamped result for that input is 0. (source: the comment stating clamping to [0, 1])
OBSERVATION: For enthalpyKjKg = 300, hfKjKg = 50, hgKjKg = 200, raw is 2.333..., so the function returns 0. (source: supplied source text)
INFERENCE: The expected clamped result for that input is 1. (source: the comment stating clamping to [0, 1])
OBSERVATION: For enthalpyKjKg = 100, hfKjKg = 50, hgKjKg = 200, raw is 1, so the function returns 1. (source: supplied source text)
INFERENCE: With the corrected formula, the expected result is 1/3. (source: the comment stating x = (h - hf) / (hg - hf))
OBSERVATION: steamQuality performs division by (hgKjKg - hfKjKg) without checking whether that denominator is zero. (source: supplied source text)
UNKNOWN: The intended behavior for hgKjKg equal to hfKjKg is not specified by the source. (source: supplied source text; no error-handling or special-case logic is present)
OBSERVATION: separatorEfficiency returns steamFlowKgS / totalFlowKgS. (source: supplied source text)
OBSERVATION: separatorEfficiency performs division by totalFlowKgS without checking whether totalFlowKgS is zero. (source: supplied source text)
UNKNOWN: The intended behavior for totalFlowKgS equal to zero, or for negative flow values, is not specified by the source. (source: supplied source text; no validation or special-case logic is present)
OBSERVATION: kelvinToCelsius returns kelvin + 273.15. (source: supplied source text)
INFERENCE: kelvinToCelsius has a unit-conversion sign error; converting kelvin to celsius requires subtracting 273.15. (source: the observation above and the function name)
OBSERVATION: For kelvin = 273.15, kelvinToCelsius returns 546.3. (source: supplied source text)
INFERENCE: The expected result for that input is 0. (source: the function name and standard kelvin-to-celsius conversion)
