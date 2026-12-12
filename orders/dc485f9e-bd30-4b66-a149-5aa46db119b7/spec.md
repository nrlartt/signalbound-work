# Specification

## Interfaces

feedGrams(count, sizeCm) returns a number of grams.
tankLitres(length, width, height) returns a number of litres.
ticket(age, member) returns a number of currency units.
feedingAt(minute) returns a feeding name or "none".
tankCode(zone, number) returns a tank identifier string.

## Data model

Zones are fixed short codes: reef, kelp, river, deep.
Feedings are fixed start minutes with names: 600 Sharks, 720 Rays, 900 Otters.
Each feeding covers a twenty-minute window starting at its start minute.
Ticket base prices are 0 for under 4, 650 for under 16, 700 for 65 and older, and 1100 otherwise.
Member tickets are half price rounded down.
Zone display codes are reef RF, kelp KP, river RV, deep DP.

## Requirements

1. feedGrams accepts a fish count from 1 to 500 inclusive and a size in centimetres from 1 to 60 inclusive.
2. feedGrams rejects any count outside that range or non-integer with "count?".
3. feedGrams rejects any size outside that range or non-integer with "size?".
4. feedGrams computes grams by multiplying count by size by 3, dividing by 10, rounding up, then dividing by 10.
5. tankLitres accepts three dimensions each an integer from 10 to 400 centimetres inclusive.
6. tankLitres rejects any dimension outside that range or non-integer with "cm?".
7. tankLitres computes litres by multiplying the three dimensions, multiplying by 9, dividing by 10000, and rounding down.
8. ticket accepts an age integer from 0 to 120 inclusive and a boolean member flag.
9. ticket rejects age outside that range or non-integer with "age?".
10. ticket rejects a non-boolean member flag with "member?".
11. ticket applies base price tiers by age and halves the price rounded down for members.
12. feedingAt accepts a minute integer from 540 to 1080 inclusive.
13. feedingAt rejects any minute outside that range or non-integer with "minute?".
14. feedingAt returns the name of the feeding whose twenty-minute window contains the minute, inclusive at the start and exclusive at the end.
15. feedingAt returns "none" when no window contains the minute.
16. tankCode accepts a zone string that is one of the fixed zones and a number integer from 1 to 99 inclusive.
17. tankCode rejects an unknown or non-string zone with "zone?".
18. tankCode rejects a number outside that range or non-integer with "n?".
19. tankCode returns the zone code, a hyphen, and the number zero-padded to two digits.

## Formats

Error messages are exactly "count?", "size?", "cm?", "age?", "member?", "minute?", "zone?", and "n?".
Tank codes are two uppercase letters, a hyphen, and two digits.
Feeding names are exact strings.

## Errors

feedGrams throws "count?" for invalid count and "size?" for invalid size.
tankLitres throws "cm?" for any invalid dimension.
ticket throws "age?" for invalid age and "member?" for invalid member flag.
feedingAt throws "minute?" for invalid minute.
tankCode throws "zone?" for invalid zone and "n?" for invalid number.

## Test cases

feedGrams(1,1) equals 0.1.
feedGrams(10,4) equals 1.2.
feedGrams(500,60) equals 900.
feedGrams(2.5,5) throws "count?".
feedGrams(5,61) throws "size?".
tankLitres(100,50,40) equals 180.
tankLitres(10,10,10) equals 0.
tankLitres(33,21,17) equals 10.
tankLitres(100,50,"40") throws "cm?".
ticket(3,false) equals 0.
ticket(4,false) equals 650.
ticket(16,false) equals 1100.
ticket(64,true) equals 550.
ticket(65,false) equals 700.
ticket(15,true) equals 325.
ticket(30,1) throws "member?".
feedingAt(600) equals "Sharks".
feedingAt(619) equals "Sharks".
feedingAt(620) equals "none".
feedingAt(900) equals "Otters".
feedingAt(539) throws "minute?".
tankCode("reef",3) equals "RF-03".
tankCode("deep",99) equals "DP-99".
tankCode("kelp",3) equals "KP-03".
tankCode("river",3) equals "RV-03".
tankCode("constructor",3) throws "zone?".
tankCode("river",100) throws "n?".