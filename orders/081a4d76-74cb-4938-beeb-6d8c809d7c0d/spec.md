# Specification

## Interfaces
- nextCar accepts one string argument representing a time in 24-hour form and returns a string naming the next scheduled departure, or a string indicating the first departure of the following day.
- loadCheck accepts two numeric arguments, passenger count and luggage mass in kilograms, and returns a string stating whether the combined load is within limit together with the total mass.
- fare accepts two arguments, passenger age as a number and peak flag as a boolean, and returns an integer fare in the currency's minor unit.
- gradient accepts two numeric arguments, rise and run, and returns an integer gradient expressed in thousandths.
- carTag accepts two arguments, a car name string and a trip number, and returns a formatted tag string.

## Data model
- Scheduled service runs from 08:00 to 18:40 inclusive, with departures every twenty minutes.
- The first departure of the following day is 08:00.
- Passenger mass is fixed at 80 kilograms per passenger.
- The maximum combined mass of passengers and luggage is 4800 kilograms.
- Passenger count must be an integer from 0 to 60 inclusive.
- Luggage mass must be an integer from 0 to 2000 kilograms inclusive.
- Age must be an integer from 0 to 120 inclusive.
- Peak flag must be a boolean value.
- Rise must be a non-negative integer.
- Run must be a positive integer.
- Car names are drawn from a fixed set of two identifiers.
- Trip numbers must be integers from 1 to 9999 inclusive.
- Fare bands are defined by age thresholds at 5, 16 and 65 years.
- Peak fares are calculated by multiplying the base fare by five quarters and discarding any fraction.
- Gradient is calculated as rise times one thousand divided by run, rounded to the nearest integer.
- Tags combine a fixed prefix, a car code, and a zero-padded four-digit trip number.

## Requirements
1. nextCar shall accept only strings matching exactly two digits, a colon, and exactly two digits, with the hour from 00 to 23 and the minute from 00 to 59; any other input shall produce an error.
2. For a time at or before 08:00, nextCar shall return 08:00.
3. For a time after 08:00 and at or before 18:40, nextCar shall return the next departure at a twenty-minute boundary after 08:00, rounding up to the next boundary when the time falls between departures.
4. For a time after 18:40, nextCar shall return the text indicating tomorrow's first departure at 08:00.
5. loadCheck shall reject passenger counts that are not integers or are outside 0 to 60 with a passenger error.
6. loadCheck shall reject luggage masses that are not integers or are outside 0 to 2000 with a luggage error.
7. loadCheck shall compute total mass as passenger count times 80 plus luggage mass.
8. loadCheck shall report ok when total mass is at most 4800 and over otherwise, followed by the total mass.
9. fare shall reject ages that are not integers or are outside 0 to 120 with an age error.
10. fare shall reject peak flags that are not booleans with a peak error.
11. fare shall return zero for ages below 5.
12. fare shall return 300 for ages from 5 to 15 inclusive.
13. fare shall return 600 for ages from 16 to 64 inclusive.
14. fare shall return 350 for ages from 65 to 120 inclusive.
15. When peak is true, fare shall return the base fare times five quarters with the fractional part discarded.
16. gradient shall reject run values that are not positive integers with a run error.
17. gradient shall reject rise values that are not non-negative integers with a rise error.
18. gradient shall return the rounded value of rise times one thousand divided by run.
19. carTag shall reject car names that are not strings or are not one of the two fixed car identifiers with a car error.
20. carTag shall reject trip numbers that are not integers from 1 to 9999 with a trip error.
21. carTag shall return a tag beginning with KR-, followed by the car code, followed by the trip number padded to four digits.

## Formats
- Time input to nextCar is HH:MM with two-digit hour and two-digit minute.
- nextCar output is HH:MM for same-day departures or the phrase tomorrow 08:00 for overnight requests.
- loadCheck output is ok <total> or over <total>, where total is an integer.
- fare output is an integer.
- gradient output is an integer.
- carTag output is KR-<code><trip>, where code is one fixed letter per car and trip is zero-padded to four digits.

## Errors
- Invalid time input to nextCar throws an error with the message time?.
- Invalid passenger count to loadCheck throws an error with the message passengers?.
- Invalid luggage mass to loadCheck throws an error with the message luggage?.
- Invalid age to fare throws an error with the message age?.
- Invalid peak flag to fare throws an error with the message peak?.
- Invalid run to gradient throws an error with the message run?.
- Invalid rise to gradient throws an error with the message rise?.
- Invalid car name to carTag throws an error with the message car?.
- Invalid trip number to carTag throws an error with the message trip?.

## Test cases
- nextCar("00:00") equals 08:00.
- nextCar("08:00") equals 08:00.
- nextCar("08:01") equals 08:20.
- nextCar("08:20") equals 08:20.
- nextCar("12:59") equals 13:00.
- nextCar("18:40") equals 18:40.
- nextCar("18:41") equals tomorrow 08:00.
- nextCar("23:59") equals tomorrow 08:00.
- nextCar("24:00") throws time?.
- nextCar("8:05") throws time?.
- nextCar("12:60") throws time?.
- nextCar(undefined) throws time?.
- loadCheck(60,0) equals ok 4800.
- loadCheck(60,1) equals over 4801.
- loadCheck(55,400) equals ok 4800.
- loadCheck(0,2000) equals ok 2000.
- loadCheck(61,0) throws passengers?.
- loadCheck(10,2001) throws luggage?.
- loadCheck(10.5,0) throws passengers?.
- loadCheck("10",0) throws passengers?.
- fare(4,false) equals 0.
- fare(5,false) equals 300.
- fare(15,true) equals 375.
- fare(16,false) equals 600.
- fare(16,true) equals 750.
- fare(64,true) equals 750.
- fare(65,false) equals 350.
- fare(65,true) equals 437.
- fare(121,false) equals 600.
- fare(30,"yes") throws peak?.
- fare(30,1) throws peak?.
- gradient(1,3) equals 333.
- gradient(2,3) equals 667.
- gradient(1,8) equals 125.
- gradient(1,16) equals 63.
- gradient(3,16) equals 188.
- gradient(0,5) equals 0.
- gradient(5,0) throws run?.
- gradient(-1,5) throws rise?.
- gradient(1,2.5) throws run?.
- carTag("upper",7) equals KR-U0007.
- carTag("lower",9999) equals KR-L9999.
- carTag("upper",0) throws trip?.
- carTag("upper",10000) throws trip?.
- carTag("Upper",7) throws car?.
- carTag("constructor",7) throws car?.
- carTag("middle",7) throws car?.