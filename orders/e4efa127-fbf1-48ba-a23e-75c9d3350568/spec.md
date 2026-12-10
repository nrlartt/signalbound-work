# Specification

## Interfaces

The front desk helper exposes five functions.

session accepts one time string and returns a string describing rink availability.
skateSize accepts one whole number of millimetres and returns a whole skate size.
resurface accepts two whole numbers, minutes and skaters, and returns a string describing when resurfacing is due.
hireFee accepts two whole numbers, age and hours, and returns a whole fee in minor currency units.
lockerCode accepts one zone string and one whole locker number and returns a locker code string.

## Data model

Session times are measured in minutes after midnight. The day has five session starts at 600, 750, 900, 1050 and 1200 minutes. Each session lasts 90 minutes. Times outside the day or outside the accepted format are rejected.

Skate sizes are whole numbers derived from foot length in millimetres. Valid foot lengths run from 200 to 320 inclusive.

Resurfacing state is described by minutes since the last resurface and the number of skaters. Minutes run from 0 to 300 inclusive. Skaters run from 0 to 400 inclusive.

Hire fees depend on age in whole years and hire length in whole hours. Age runs from 0 to 120 inclusive. Hours run from 1 to 4 inclusive.

Locker codes use one of three fixed zones and a locker number from 1 to 250 inclusive.

## Requirements

1. session must accept exactly strings matching two digits, colon, two digits, with the first part from 00 to 23 and the second part from 00 to 59. Any other input, including undefined, must be rejected.
2. For an accepted time, session must find the first session start at or after the given time. If the time falls inside a session window, session must report that the rink is open until the end of that session. If the time is before the next session start, session must report the next start time. If the time is at or after the end of the last session, session must report the next day's first start.
3. skateSize must accept only whole numbers from 200 to 320 inclusive. It must add 15 to the foot length, multiply by 3, divide by 20, and round up to the next whole number.
4. resurface must accept only whole minutes from 0 to 300 inclusive and only whole skaters from 0 to 400 inclusive.
5. If minutes is 120 or more, or minutes times skaters is 6000 or more, resurface must report that resurfacing is due.
6. Otherwise resurface must start from 120 minus minutes. If skaters is greater than zero, it must reduce that value to the smaller of itself and the ceiling of (6000 minus minutes times skaters) divided by skaters. It must then report the result in minutes.
7. hireFee must accept only whole ages from 0 to 120 inclusive and only whole hours from 1 to 4 inclusive.
8. For ages below 12 the hourly rate is 250. For ages 12 and above the hourly rate is 400. The fee is rate times hours, capped at 1200.
9. lockerCode must accept only a string that is an exact key of the fixed zone map. It must accept only whole locker numbers from 1 to 250 inclusive.
10. The code must combine the fixed zone prefix, a hyphen, and the locker number padded to three digits with leading zeros.

## Formats

Time strings use HH:MM with two-digit hour and minute. Availability strings use either "open until HH:MM", "next HH:MM", or "next tomorrow 10:00".

Skate size results are whole numbers.

Resurface results use either "due" or "in N min" with a whole number of minutes.

Hire fee results are whole numbers.

Locker codes use the form FM-ZNNN where Z is a single zone letter and NNN is a three-digit number with leading zeros.

## Errors

Invalid session input must throw an error with the message time?.
Invalid skate size input must throw an error with the message foot?.
Invalid resurface minutes must throw an error with the message minutes?. Invalid resurface skaters must throw an error with the message skaters?.
Invalid hire fee age must throw an error with the message age?. Invalid hire fee hours must throw an error with the message hours?.
Invalid locker zone must throw an error with the message zone?. Invalid locker number must throw an error with the message n?.

## Test cases

session("09:59") returns "next 10:00". session("10:00") returns "open until 11:30". session("11:29") returns "open until 11:30". session("11:30") returns "next 12:30". session("12:00") returns "next 12:30". session("16:29") returns "open until 17:30". session("16:30") returns "next 20:00". session("20:00") returns "open until 21:30". session("21:29") returns "open until 21:30". session("21:30") returns "next tomorrow 10:00". session("23:59") returns "next tomorrow 10:00". session("24:00") throws time?. session("9:00") throws time?. session(undefined) throws time?.
skateSize(200) returns 32. skateSize(245) returns 39. skateSize(250) returns 40. skateSize(251) returns 40. skateSize(265) returns 42. skateSize(320) returns 50. skateSize(199) throws foot?. skateSize(321) throws foot?. skateSize(250.5) throws foot?.
resurface(0,0) returns "in 120 min". resurface(60,0) returns "in 60 min". resurface(119,0) returns "in 1 min". resurface(120,0) returns "due". resurface(30,100) returns "in 30 min". resurface(59,100) returns "in 1 min". resurface(60,100) returns "due". resurface(10,7) returns "in 110 min". resurface(50,119) returns "in 1 min". resurface(301,10) throws minutes?. resurface(10,401) throws skaters?. resurface(10,-1) throws skaters?.
hireFee(11,1) returns 250. hireFee(12,1) returns 400. hireFee(11,4) returns 1000. hireFee(30,3) returns 1200. hireFee(30,4) returns 1200. hireFee(30,0) throws hours?. hireFee(30,5) throws hours?. hireFee(121,2) throws age?. hireFee(30,2.5) throws hours?.
lockerCode("north",7) returns "FM-N007". lockerCode("rink",250) returns "FM-R250". lockerCode("south",1) returns "FM-S001". lockerCode("south",0) throws n?. lockerCode("south",251) throws n?. lockerCode("North",7) throws zone?. lockerCode("valueOf",7) throws zone?. lockerCode("east",7) throws zone?.

Open question: whether callers interpret session times as UTC or local time is not established by the helper source.
Open question: whether the helper is deployed in any production system is not established by the brief.
Open question: whether the helper is consumed as an ES module or copied inline is not established by the brief.

