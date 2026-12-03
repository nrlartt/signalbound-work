# Findings

## Helper execution

OBSERVATION: sowIndoors("lettuce","2027-04-20") returned "2027-03-23" (source: program output)
OBSERVATION: sowIndoors("pepper","2027-04-20") returned "2027-02-24" (source: program output)
OBSERVATION: sowIndoors("squash","2028-03-10") returned "2028-02-07" (source: program output)
OBSERVATION: sowIndoors("bean","2028-03-05") returned "2028-02-19" (source: program output)
OBSERVATION: sowIndoors("pepper","2028-04-02") returned "2028-02-06" (source: program output)
OBSERVATION: sowIndoors("pepper","2027-02-30") threw Error: date? (source: program output)
OBSERVATION: sowIndoors("pepper","2027-2-3") threw Error: date? (source: program output)
OBSERVATION: sowIndoors("Pepper","2027-04-20") threw Error: crop? (source: program output)
OBSERVATION: sowIndoors("toString","2027-04-20") threw Error: crop? (source: program output)
OBSERVATION: sowIndoors("bean",undefined) threw Error: date? (source: program output)
OBSERVATION: plantOut("lettuce","2027-04-20") returned "2027-04-06" (source: program output)
OBSERVATION: plantOut("bean","2027-04-20") returned "2027-04-27" (source: program output)
OBSERVATION: plantOut("squash","2027-12-20") returned "2028-01-03" (source: program output)
OBSERVATION: plantOut("pepper","2028-02-10") returned "2028-03-03" (source: program output)
OBSERVATION: plantOut("lettuce","2028-03-05") returned "2028-02-19" (source: program output)
OBSERVATION: traysNeeded(100,24,0) returned 5 (source: program output)
OBSERVATION: traysNeeded(100,24,20) returned 6 (source: program output)
OBSERVATION: traysNeeded(500,40,10) returned 14 (source: program output)
OBSERVATION: traysNeeded(1,60,0) returned 1 (source: program output)
OBSERVATION: traysNeeded(50000,60,100) returned 1667 (source: program output)
OBSERVATION: traysNeeded with seeds 0 threw Error: seeds? (source: program output)
OBSERVATION: traysNeeded with seeds 50001 threw Error: seeds? (source: program output)
OBSERVATION: traysNeeded with seeds 10.5 threw Error: seeds? (source: program output)
OBSERVATION: traysNeeded(100,48,0) threw Error: cells? (source: program output)
OBSERVATION: traysNeeded(100,24,101) threw Error: spare? (source: program output)
OBSERVATION: traysNeeded(100,24,2.5) threw Error: spare? (source: program output)
OBSERVATION: packetVerdict("lettuce",2024,2026) returned "fresh" (source: program output)
OBSERVATION: packetVerdict("lettuce",2023,2026) returned "test first" (source: program output)
OBSERVATION: packetVerdict("lettuce",2022,2026) returned "retire" (source: program output)
OBSERVATION: packetVerdict("pepper",2025,2026) returned "fresh" (source: program output)
OBSERVATION: packetVerdict("pepper",2024,2026) returned "retire" (source: program output)
OBSERVATION: packetVerdict("squash",2021,2026) returned "fresh" (source: program output)
OBSERVATION: packetVerdict("squash",2020,2026) returned "test first" (source: program output)
OBSERVATION: packetVerdict("bean",2026,2026) returned "fresh" (source: program output)
OBSERVATION: packetVerdict("bean",2027,2026) threw Error: year? (source: program output)
OBSERVATION: packetVerdict("bean",2020.5,2026) threw Error: year? (source: program output)
OBSERVATION: packetCode("bean",2024,7) returned "BEAN-24-007" (source: program output)
OBSERVATION: packetCode("lettuce",2009,123) returned "LET-09-123" (source: program output)
OBSERVATION: packetCode("squash",2000,999) returned "SQU-00-999" (source: program output)
OBSERVATION: packetCode("pepper",2099,1) returned "PEP-99-001" (source: program output)
OBSERVATION: packetCode("bean",1999,7) threw Error: year? (source: program output)
OBSERVATION: packetCode("bean",2100,7) threw Error: year? (source: program output)
OBSERVATION: packetCode("bean",2024,0) threw Error: lot? (source: program output)
OBSERVATION: packetCode("bean",2024,1000) threw Error: lot? (source: program output)
OBSERVATION: packetCode("bean",2024,7.5) threw Error: lot? (source: program output)
OBSERVATION: packetCode("kale",2024,7) threw Error: crop? (source: program output)

## Name and date validation

OBSERVATION: pickCrop rejects any input that is not a string or is not an own property of CROPS (source: helper source, pickCrop function)
INFERENCE: "toString" is rejected because it is not an own property of the CROPS object, even though it exists on Object.prototype (source: helper source, pickCrop function)
INFERENCE: "Pepper" is rejected because property lookup is case-sensitive and only lowercase keys exist (source: helper source, CROPS object and pickCrop function)
OBSERVATION: dayStamp requires input matching /^(\d{4})-(\d{2})-(\d{2})$/ exactly (source: helper source, dayStamp function)
INFERENCE: "2027-2-3" is rejected because the month and day fields must be two digits each (source: helper source, dayStamp function)
INFERENCE: "2027-02-30" is rejected because Date.UTC rolls the nonexistent day into March, so the reconstructed month no longer equals February (source: helper source, dayStamp function)

## Program output

OBSERVATION: The script printed each result line in the order the calls were listed (source: program output)

## Unknowns

UNKNOWN: Whether the helper is exported as a module in any package registry or only exists as the supplied source text (source: brief supplied source text only; no registry or installation was examined)
UNKNOWN: Whether the helper runs on Node versions earlier than 22 (source: brief states Node 22+ but no version compatibility testing was performed)
UNKNOWN: Whether any caller depends on the exact millisecond timestamp rather than the ISO date string returned (source: helper source returns ISO strings only; no caller code was examined)