# Findings

## abvFromBrix results
OBSERVATION: abvFromBrix(8) returned 4.4 (source: helper source abvFromBrix, call with brix 8)
OBSERVATION: abvFromBrix(12) returned 6.6 (source: helper source abvFromBrix, call with brix 12)
OBSERVATION: abvFromBrix(13) returned 7.15 (source: helper source abvFromBrix, call with brix 13)
OBSERVATION: abvFromBrix(20) returned 11 (source: helper source abvFromBrix, call with brix 20)
OBSERVATION: abvFromBrix(7) threw Error: brix? (source: helper source abvFromBrix, call with brix 7)
OBSERVATION: abvFromBrix(21) threw Error: brix? (source: helper source abvFromBrix, call with brix 21)
OBSERVATION: abvFromBrix(12.5) threw Error: brix? (source: helper source abvFromBrix, call with brix 12.5)

## juiceLitres results
OBSERVATION: juiceLitres(100, "sharp") returned 70 (source: helper source juiceLitres, call with kg 100 variety sharp)
OBSERVATION: juiceLitres(3, "sweet") returned 1 (source: helper source juiceLitres, call with kg 3 variety sweet)
OBSERVATION: juiceLitres(7, "bittersweet") returned 4 (source: helper source juiceLitres, call with kg 7 variety bittersweet)
OBSERVATION: juiceLitres(2000, "sharp") returned 1400 (source: helper source juiceLitres, call with kg 2000 variety sharp)
OBSERVATION: juiceLitres(0, "sharp") threw Error: kg? (source: helper source juiceLitres, call with kg 0 variety sharp)
OBSERVATION: juiceLitres(10, "Sharp") threw Error: variety? (source: helper source juiceLitres, call with kg 10 variety Sharp)
OBSERVATION: juiceLitres(10, "toString") threw Error: variety? (source: helper source juiceLitres, call with kg 10 variety toString)
OBSERVATION: juiceLitres(10, "crab") threw Error: variety? (source: helper source juiceLitres, call with kg 10 variety crab)

## bottles results
OBSERVATION: bottles(1, 330) returned { full: 3, leftoverMl: 10 } (source: helper source bottles, call with litres 1 size 330)
OBSERVATION: bottles(1, 750) returned { full: 1, leftoverMl: 250 } (source: helper source bottles, call with litres 1 size 750)
OBSERVATION: bottles(3, 500) returned { full: 6, leftoverMl: 0 } (source: helper source bottles, call with litres 3 size 500)
OBSERVATION: bottles(0, 330) returned { full: 0, leftoverMl: 0 } (source: helper source bottles, call with litres 0 size 330)
OBSERVATION: bottles(10, 750) returned { full: 13, leftoverMl: 250 } (source: helper source bottles, call with litres 10 size 750)
OBSERVATION: bottles(5001, 330) threw Error: litres? (source: helper source bottles, call with litres 5001 size 330)
OBSERVATION: bottles(1, 700) threw Error: size? (source: helper source bottles, call with litres 1 size 700)
OBSERVATION: bottles(1, "330") threw Error: size? (source: helper source bottles, call with litres 1 size "330")

## caskLabel results
OBSERVATION: caskLabel(2026, 7) returned "HC26-07B" (source: helper source caskLabel, call with year 2026 cask 7)
OBSERVATION: caskLabel(2000, 1) returned "HC00-01A" (source: helper source caskLabel, call with year 2000 cask 1)
OBSERVATION: caskLabel(2099, 64) returned "HC99-64H" (source: helper source caskLabel, call with year 2099 cask 64)
OBSERVATION: caskLabel(2031, 12) returned "HC31-12C" (source: helper source caskLabel, call with year 2031 cask 12)
OBSERVATION: caskLabel(1999, 5) threw Error: year? (source: helper source caskLabel, call with year 1999 cask 5)
OBSERVATION: caskLabel(2026, 65) threw Error: cask? (source: helper source caskLabel, call with year 2026 cask 65)
OBSERVATION: caskLabel(2026, 0) threw Error: cask? (source: helper source caskLabel, call with year 2026 cask 0)

## pickerPay results
OBSERVATION: pickerPay(0) returned 0 (source: helper source pickerPay, call with crates 0)
OBSERVATION: pickerPay(20) returned 2400 (source: helper source pickerPay, call with crates 20)
OBSERVATION: pickerPay(21) returned 2550 (source: helper source pickerPay, call with crates 21)
OBSERVATION: pickerPay(50) returned 6900 (source: helper source pickerPay, call with crates 50)
OBSERVATION: pickerPay(51) returned 7080 (source: helper source pickerPay, call with crates 51)
OBSERVATION: pickerPay(200) returned 34500 (source: helper source pickerPay, call with crates 200)
OBSERVATION: pickerPay(201) threw Error: crates? (source: helper source pickerPay, call with crates 201)
OBSERVATION: pickerPay(-1) threw Error: crates? (source: helper source pickerPay, call with crates -1)
OBSERVATION: pickerPay("5") threw Error: crates? (source: helper source pickerPay, call with crates "5")

## Explanations
INFERENCE: abvFromBrix(13) has two decimals because 13 multiplied by 55 equals 715, divided by 100 equals 7.15, and Math.round leaves 7.15 unchanged (source: OBSERVATION abvFromBrix(13) returned 7.15 and helper source abvFromBrix)
INFERENCE: juiceLitres(10, "toString") throws because the variety check uses Object.hasOwn(YIELD, variety), and "toString" is not an own property of the YIELD object even though it exists on its prototype (source: OBSERVATION juiceLitres(10, "toString") threw Error: variety? and helper source juiceLitres)
INFERENCE: caskLabel(2026, 7) ends in "B" because (2026 + 7) modulo 8 equals 1, and CHECK at index 1 is "B" (source: OBSERVATION caskLabel(2026, 7) returned "HC26-07B" and helper source caskLabel)

## Unknowns
UNKNOWN: whether a real Node 22+ run produces identical printed output, because no execution environment was available to run the helper script (source: attempt to run helper script, no runtime available)
UNKNOWN: the exact printed formatting of each call next to its result, because the helper script itself was not executed and no printed output was captured (source: attempt to run helper script, no runtime available)