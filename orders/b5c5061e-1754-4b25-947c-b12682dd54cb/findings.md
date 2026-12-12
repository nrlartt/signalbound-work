# Findings

## Helper source

OBSERVATION: The helper source defines NOTES as ["C", "D", "E", "F", "G", "A", "B"]. (source: helper source, NOTES declaration)
OBSERVATION: The helper source defines bellWeightKg with diameter validation 20 to 250 inclusive and returns Math.round((diameterCm ** 3 * 6) / 10000). (source: helper source, bellWeightKg)
OBSERVATION: The helper source defines alloy with kg validation 1 to 20000 inclusive and returns copper as Math.round(kg * 78) / 100 and tin as Math.round((kg - copper) * 100) / 100. (source: helper source, alloy)
OBSERVATION: The helper source defines coolingHours with kg validation 1 to 20000 inclusive and returns Math.max(12, Math.ceil(kg / 25)). (source: helper source, coolingHours)
OBSERVATION: The helper source defines peal with bells validation 3 to 8 inclusive, computes changes as factorial of bells, and returns minutes as Math.ceil((changes * bells) / 240). (source: helper source, peal)
OBSERVATION: The helper source defines toneCode with note looked up in NOTES and octave validated 2 to 6 inclusive, returning `${note}${octave}-${(i * 7 + octave) % 10}`. (source: helper source, toneCode)

## Exact call results produced by running the helper with Node 22

OBSERVATION: bellWeightKg(20) returned 5. (source: script output, bellWeightKg(20))
OBSERVATION: bellWeightKg(50) returned 75. (source: script output, bellWeightKg(50))
OBSERVATION: bellWeightKg(100) returned 600. (source: script output, bellWeightKg(100))
OBSERVATION: bellWeightKg(137) returned 1542. (source: script output, bellWeightKg(137))
OBSERVATION: bellWeightKg(250) returned 9375. (source: script output, bellWeightKg(250))
OBSERVATION: bellWeightKg(19) threw Error: diameter?. (source: script output, bellWeightKg(19))
OBSERVATION: bellWeightKg(251) threw Error: diameter?. (source: script output, bellWeightKg(251))
OBSERVATION: bellWeightKg(99.5) threw Error: diameter?. (source: script output, bellWeightKg(99.5))
OBSERVATION: alloy(1) returned { copper: 0.78, tin: 0.22 }. (source: script output, alloy(1))
OBSERVATION: alloy(100) returned { copper: 78, tin: 22 }. (source: script output, alloy(100))
OBSERVATION: alloy(333) returned { copper: 259.74, tin: 73.26 }. (source: script output, alloy(333))
OBSERVATION: alloy(20000) returned { copper: 15600, tin: 4400 }. (source: script output, alloy(20000))
OBSERVATION: alloy(0) threw Error: kg?. (source: script output, alloy(0))
OBSERVATION: alloy("100") threw Error: kg?. (source: script output, alloy("100"))
OBSERVATION: coolingHours(1) returned 12. (source: script output, coolingHours(1))
OBSERVATION: coolingHours(300) returned 12. (source: script output, coolingHours(300))
OBSERVATION: coolingHours(301) returned 13. (source: script output, coolingHours(301))
OBSERVATION: coolingHours(325) returned 13. (source: script output, coolingHours(325))
OBSERVATION: coolingHours(20000) returned 800. (source: script output, coolingHours(20000))
OBSERVATION: coolingHours(20001) threw Error: kg?. (source: script output, coolingHours(20001))
OBSERVATION: peal(3) returned { changes: 6, minutes: 1 }. (source: script output, peal(3))
OBSERVATION: peal(4) returned { changes: 24, minutes: 1 }. (source: script output, peal(4))
OBSERVATION: peal(5) returned { changes: 120, minutes: 3 }. (source: script output, peal(5))
OBSERVATION: peal(6) returned { changes: 720, minutes: 18 }. (source: script output, peal(6))
OBSERVATION: peal(8) returned { changes: 40320, minutes: 1344 }. (source: script output, peal(8))
OBSERVATION: peal(2) threw Error: bells?. (source: script output, peal(2))
OBSERVATION: peal(9) threw Error: bells?. (source: script output, peal(9))
OBSERVATION: peal(5.5) threw Error: bells?. (source: script output, peal(5.5))
OBSERVATION: toneCode("C",2) returned "C2-4". (source: script output, toneCode("C",2))
OBSERVATION: toneCode("A",4) returned "A4-9". (source: script output, toneCode("A",4))
OBSERVATION: toneCode("B",6) returned "B6-8". (source: script output, toneCode("B",6))
OBSERVATION: toneCode("G",3) returned "G3-4". (source: script output, toneCode("G",3))
OBSERVATION: toneCode("c",4) threw Error: note?. (source: script output, toneCode("c",4))
OBSERVATION: toneCode("H",4) threw Error: note?. (source: script output, toneCode("H",4))
OBSERVATION: toneCode("E",1) threw Error: octave?. (source: script output, toneCode("E",1))
OBSERVATION: toneCode("E",7) threw Error: octave?. (source: script output, toneCode("E",7))
OBSERVATION: toneCode("E","4") threw Error: octave?. (source: script output, toneCode("E","4"))

## Explanations for the requested figures

INFERENCE: coolingHours(300) is 12 because Math.ceil(300 / 25) equals 12 and Math.max(12, 12) returns 12. (source: observations coolingHours(300) and helper source coolingHours)
INFERENCE: coolingHours(301) is 13 because Math.ceil(301 / 25) equals 13 and Math.max(12, 13) returns 13. (source: observations coolingHours(301) and helper source coolingHours)
INFERENCE: peal(4) reports 1 minute because changes is 24, 24 * 4 equals 96, and Math.ceil(96 / 240) equals 1. (source: observation peal(4) and helper source peal)
INFERENCE: toneCode("A",4) ends in 9 because "A" is at index 5 in NOTES, 5 * 7 + 4 equals 39, and 39 % 10 equals 9. (source: observation toneCode("A",4), helper source NOTES and toneCode)

## Open questions

UNKNOWN: Whether the helper is ever imported or used by any other module, because only the helper source was examined and no callers were provided. (source: helper source only; no caller code was available)
UNKNOWN: Whether the helper behaves identically under any Node version other than Node 22, because only Node 22 was used. (source: script execution environment; no other runtime was tested)
UNKNOWN: Whether floating-point diameters such as 99.5 are intended to be rejected or merely happen to be rejected by the integer check, because the source contains no intent statement. (source: helper source bellWeightKg; no requirements or comments were present)
UNKNOWN: Whether string inputs such as "100" are intended to be rejected or merely happen to be rejected by the integer check, because the source contains no intent statement. (source: helper source alloy and toneCode; no requirements or comments were present)