# Specification

## Interfaces

cueAt(start, offsetMin)
- start: a string in 24-hour HH:MM format with exactly two digits for hour and two for minute
- offsetMin: a whole number of minutes
- returns: a time string in HH:MM format, optionally followed by +N where N is a positive whole day count
- throws: an error when start is missing, null, undefined, or not a valid HH:MM time; throws an error when offsetMin is not an integer or is outside the inclusive range 0 to 600

seatPrice(row, matinee)
- row: a single uppercase letter from A to P inclusive
- matinee: a boolean value
- returns: a whole number representing the seat price in the theatre's own currency unit
- throws: an error when row is not a string matching A through P; throws an error when matinee is not a boolean

runtime(acts, intervalMin)
- acts: an array containing one to five whole numbers, each between 1 and 90 inclusive
- intervalMin: a whole number between 0 and 30 inclusive
- returns: a whole number representing total minutes
- throws: an error when acts is not an array, is empty, has more than five entries, or any entry is not an integer in the range 1 to 90; throws an error when intervalMin is not an integer or is outside 0 to 30

stringsNeeded(joints)
- joints: a whole number between 2 and 20 inclusive
- returns: a whole number
- throws: an error when joints is not an integer or is outside 2 to 20

castCode(role, n)
- role: a string that is an own key of the theatre's role table
- n: a whole number between 1 and 99 inclusive
- returns: a string code in the form PM-<letter><two-digit number>
- throws: an error when role is not a string or is not an own key of the role table; throws an error when n is not an integer or is outside 1 to 99

## Data model

- Role table: a fixed mapping from role names to single-letter codes; only own properties of this table are valid roles
- Price bands: rows A to C use the highest band, rows D to J use the middle band, rows K to P use the lowest band
- Matinee discount: the matinee price is the full price multiplied by four and divided by five, with the fractional part discarded
- Day rollover: a day count is the number of complete 1440-minute periods contained in the sum of start minutes and offset minutes
- Time of day: the remainder of total minutes after removing complete days, expressed as HH:MM
- Interval count: the number of intervals between acts is the number of acts minus one

## Requirements

1. cueAt shall accept only a start string matching exactly two digits, a colon, and exactly two digits, with hour 00 to 23 and minute 00 to 59.
2. cueAt shall accept only an offset that is an integer from 0 to 600 inclusive.
3. cueAt shall compute total minutes as start hour times 60 plus start minute plus offset.
4. cueAt shall derive the day count as the whole number of total minutes divided by 1440.
5. cueAt shall derive the time of day as total minutes modulo 1440.
6. cueAt shall format the time of day as two-digit hour, colon, two-digit minute.
7. cueAt shall append +N to the formatted time only when the day count is greater than zero, where N is the day count.
8. cueAt shall return the formatted time alone when the day count is zero.
9. seatPrice shall accept only a row string of exactly one character from A to P inclusive.
10. seatPrice shall accept only a boolean matinee argument.
11. seatPrice shall assign rows A to C to the highest price band.
12. seatPrice shall assign rows D to J to the middle price band.
13. seatPrice shall assign rows K to P to the lowest price band.
14. seatPrice shall apply the matinee discount by multiplying the band price by four, dividing by five, and discarding any remainder.
15. seatPrice shall return the full band price when matinee is false.
16. runtime shall accept only an array with one to five elements.
17. runtime shall accept only act lengths that are integers from 1 to 90 inclusive.
18. runtime shall accept only an interval that is an integer from 0 to 30 inclusive.
19. runtime shall return the sum of all act lengths plus the interval multiplied by the number of acts minus one.
20. stringsNeeded shall accept only an integer from 2 to 20 inclusive.
21. stringsNeeded shall return joints plus the ceiling of joints divided by four.
22. castCode shall accept only a role string that is an own property of the role table.
23. castCode shall accept only n that is an integer from 1 to 99 inclusive.
24. castCode shall return PM- followed by the role's letter code and n zero-padded to two digits.

## Formats

- Time input: HH:MM with zero-padded two-digit hour and minute
- Time output: HH:MM, optionally suffixed by +N where N is a positive integer with no leading zeros
- Price: whole number with no currency symbol and no decimal point
- Runtime output: whole number of minutes
- Strings output: whole number
- Cast code output: PM-<uppercase letter><two-digit zero-padded number>

## Errors

- Invalid start: error message "start?"
- Invalid offset: error message "offset?"
- Invalid row: error message "row?"
- Invalid matinee: error message "matinee?"
- Invalid acts: error message "acts?"
- Invalid interval: error message "interval?"
- Invalid joints: error message "joints?"
- Invalid role: error message "role?"
- Invalid n: error message "n?"

## Test cases

1. cueAt with "19:30" and 0 returns "19:30"
2. cueAt with "19:30" and 45 returns "20:15"
3. cueAt with "19:30" and 270 returns "23:00+1"
4. cueAt with "23:59" and 1 returns "00:00+1"
5. cueAt with "00:00" and 600 returns "10:00"
6. cueAt with "22:00" and 600 returns "08:00+1"
7. cueAt with "19:30" and 601 throws "offset?"
8. cueAt with "19:30" and -5 throws "offset?"
9. cueAt with "19:30" and 2.5 throws "offset?"
10. cueAt with "24:00" and 10 throws "start?"
11. cueAt with "7:30" and 10 throws "start?"
12. cueAt with undefined and 10 throws "start?"
13. seatPrice with "A" and false returns 1800
14. seatPrice with "C" and true returns 1440
15. seatPrice with "D" and false returns 1400
16. seatPrice with "J" and true returns 1120
17. seatPrice with "K" and false returns 900
18. seatPrice with "P" and true returns 720
19. seatPrice with "Q" and false throws "row?"
20. seatPrice with "a" and false throws "row?"
21. seatPrice with "AA" and false throws "row?"
22. seatPrice with "B" and "yes" throws "matinee?"
23. runtime with [40] and 15 returns 40
24. runtime with [40,35] and 15 returns 90
25. runtime with [30,30,30] and 0 returns 90
26. runtime with [90,90,90,90,90] and 30 returns 510
27. runtime with [] and 10 throws "acts?"
28. runtime with [40,0] and 10 throws "acts?"
29. runtime with [40,91] and 10 throws "acts?"
30. runtime with [40,35] and 31 throws "interval?"
31. runtime with [40,35.5] and 10 throws "acts?"
32. runtime with "40" and 10 throws "acts?"
33. stringsNeeded with 2 returns 3
34. stringsNeeded with 4 returns 5
35. stringsNeeded with 5 returns 7
36. stringsNeeded with 9 returns 12
37. stringsNeeded with 20 returns 25
38. stringsNeeded with 1 throws "joints?"
39. stringsNeeded with 21 throws "joints?"
40. stringsNeeded with 6.5 throws "joints?"
41. castCode with "jester" and 7 returns "PM-J07"
42. castCode with "narrator" and 99 returns "PM-N99"
43. castCode with "queen" and 1 returns "PM-Q01"
44. castCode with "dragon" and 0 throws "n?"
45. castCode with "dragon" and 100 throws "n?"
46. castCode with "Queen" and 3 throws "role?"
47. castCode with "toString" and 3 throws "role?"
48. castCode with "king" and 3 throws "role?"
