# Findings

## Session observations
OBSERVATION: session("09:59") returned "next 10:00" (source: script output)
OBSERVATION: session("10:00") returned "open until 11:30" (source: script output)
OBSERVATION: session("11:29") returned "open until 11:30" (source: script output)
OBSERVATION: session("11:30") returned "next 12:30" (source: script output)
OBSERVATION: session("12:00") returned "next 12:30" (source: script output)
OBSERVATION: session("16:29") returned "open until 17:30" (source: script output)
OBSERVATION: session("16:30") returned "next 20:00" (source: script output)
OBSERVATION: session("20:00") returned "open until 21:30" (source: script output)
OBSERVATION: session("21:29") returned "open until 21:30" (source: script output)
OBSERVATION: session("21:30") returned "next tomorrow 10:00" (source: script output)
OBSERVATION: session("23:59") returned "next tomorrow 10:00" (source: script output)
OBSERVATION: session("24:00") threw Error: time? (source: script output)
OBSERVATION: session("9:00") threw Error: time? (source: script output)
OBSERVATION: session(undefined) threw Error: time? (source: script output)

## Skate size observations
OBSERVATION: skateSize(200) returned 32 (source: script output)
OBSERVATION: skateSize(245) returned 39 (source: script output)
OBSERVATION: skateSize(250) returned 40 (source: script output)
OBSERVATION: skateSize(251) returned 40 (source: script output)
OBSERVATION: skateSize(265) returned 42 (source: script output)
OBSERVATION: skateSize(320) returned 50 (source: script output)
OBSERVATION: skateSize(199) threw Error: foot? (source: script output)
OBSERVATION: skateSize(321) threw Error: foot? (source: script output)
OBSERVATION: skateSize(250.5) threw Error: foot? (source: script output)

## Resurface observations
OBSERVATION: resurface(0,0) returned "in 120 min" (source: script output)
OBSERVATION: resurface(60,0) returned "in 60 min" (source: script output)
OBSERVATION: resurface(119,0) returned "in 1 min" (source: script output)
OBSERVATION: resurface(120,0) returned "due" (source: script output)
OBSERVATION: resurface(30,100) returned "in 30 min" (source: script output)
OBSERVATION: resurface(59,100) returned "in 1 min" (source: script output)
OBSERVATION: resurface(60,100) returned "due" (source: script output)
OBSERVATION: resurface(10,7) returned "in 110 min" (source: script output)
OBSERVATION: resurface(50,119) returned "in 1 min" (source: script output)
OBSERVATION: resurface(301,10) threw Error: minutes? (source: script output)
OBSERVATION: resurface(10,401) threw Error: skaters? (source: script output)
OBSERVATION: resurface(10,-1) threw Error: skaters? (source: script output)

## Hire fee observations
OBSERVATION: hireFee(11,1) returned 250 (source: script output)
OBSERVATION: hireFee(12,1) returned 400 (source: script output)
OBSERVATION: hireFee(11,4) returned 1000 (source: script output)
OBSERVATION: hireFee(30,3) returned 1200 (source: script output)
OBSERVATION: hireFee(30,4) returned 1200 (source: script output)
OBSERVATION: hireFee(30,0) threw Error: hours? (source: script output)
OBSERVATION: hireFee(30,5) threw Error: hours? (source: script output)
OBSERVATION: hireFee(121,2) threw Error: age? (source: script output)
OBSERVATION: hireFee(30,2.5) threw Error: hours? (source: script output)

## Locker code observations
OBSERVATION: lockerCode("north",7) returned "FM-N007" (source: script output)
OBSERVATION: lockerCode("rink",250) returned "FM-R250" (source: script output)
OBSERVATION: lockerCode("south",1) returned "FM-S001" (source: script output)
OBSERVATION: lockerCode("south",0) threw Error: n? (source: script output)
OBSERVATION: lockerCode("south",251) threw Error: n? (source: script output)
OBSERVATION: lockerCode("North",7) threw Error: zone? (source: script output)
OBSERVATION: lockerCode("valueOf",7) threw Error: zone? (source: script output)
OBSERVATION: lockerCode("east",7) threw Error: zone? (source: script output)

## Explanatory observations
INFERENCE: resurface(50,119) returns "in 1 min" because the skater-based remaining time is ceil((6000 - 5950) / 119) = ceil(50 / 119) = 1, which is smaller than the minute-based remaining time of 70 (source: observations resurface(50,119) returned "in 1 min" and the helper's load rule)
INFERENCE: hireFee(30,3) equals hireFee(30,4) because both raw fees exceed the 1200 cap, so both are capped at 1200 (source: observations hireFee(30,3) returned 1200 and hireFee(30,4) returned 1200)
INFERENCE: "valueOf" is refused as a zone because the zone check uses Object.hasOwn on the fixed zone map, and "valueOf" is not one of the map's own keys even though it exists on the object prototype (source: observation lockerCode("valueOf",7) threw Error: zone?)

## Unknowns
UNKNOWN: whether the helper is used in any production system beyond this demonstration file (source: the brief supplies only the helper source and no deployment context)
UNKNOWN: whether the time strings are interpreted as UTC or local time in any caller (source: the helper source formats minutes without a time zone and the brief gives no caller context)
UNKNOWN: whether the helper functions are exported as a module or only available inline in this environment (source: the brief shows export statements but no import or runtime context)

