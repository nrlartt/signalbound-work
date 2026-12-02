# Specification

## Interfaces

The module exports four functions: readyOn, turnsDue, nextTurn and layLabel.

readyOn takes a lay name and a start date string and returns a date string.

turnsDue takes a lay name, a start date string and a today date string and returns a whole number of turn intervals due.

nextTurn takes a lay name and a date string and returns the next scheduled turn date string.

layLabel takes a whole number of days and returns a label string.

## Data model

There are four named lays: hawser, shroud, cable and yarn.

Each lay has a fixed readiness span in days and a fixed turn interval in days.

hawser has a readiness span of fourteen days and a turn interval of two days.

shroud has a readiness span of twenty-one days and a turn interval of three days.

cable has a readiness span of twenty-eight days and a turn interval of four days.

yarn has a readiness span of seven days and a turn interval of one day.

layLabel maps day counts to four labels: green, setting, tarred and shipped.

## Requirements

1. readyOn returns the date that is the readiness span after the start date, expressed as a ten-character ISO date.

2. readyOn rejects a lay name that is not one of the four named lays with an error whose message is unknown lay.

3. readyOn rejects a start date that is not a valid calendar date in the form YYYY-MM-DD with an error whose message is bad diary.

4. turnsDue returns the number of complete turn intervals between the start date and the today date.

5. turnsDue rejects a today date earlier than the start date with an error whose message is before start.

6. nextTurn returns the date one turn interval after the given date, expressed as a ten-character ISO date.

7. layLabel returns green for day counts from zero up to and including four.

8. layLabel returns setting for day counts from five up to and including eleven.

9. layLabel returns tarred for day counts from twelve up to and including twenty.

10. layLabel returns shipped for day counts of twenty-one and above.

11. layLabel rejects any input that is not a non-negative whole number with an error whose message is bad age.

12. All dates are interpreted in UTC and returned as ten-character ISO date strings without a time component.

13. The four lays and their day counts must remain exactly as specified.

## Formats

Dates are strings in the form YYYY-MM-DD, interpreted as UTC midnight.

Output dates are ten-character strings in the form YYYY-MM-DD.

Error messages are plain strings: unknown lay, bad diary, before start, bad age.

layLabel input is a whole number zero or greater.

## Errors

unknown lay is thrown when readyOn, turnsDue or nextTurn receives a lay name outside the four named lays.

bad diary is thrown when a date argument is not a string, does not match YYYY-MM-DD, or names a day that does not exist in its month and year.

before start is thrown by turnsDue when the today date is earlier than the start date.

bad age is thrown by layLabel when the day count is not a non-negative whole number.

## Test cases

1. readyOn with hawser and 2027-04-10 returns 2027-04-24.

2. readyOn with shroud and 2027-04-10 returns 2027-05-01.

3. readyOn with cable and 2027-04-10 returns 2027-05-08.

4. readyOn with yarn and 2027-04-10 returns 2027-04-17.

5. readyOn with hawser and 2028-02-29 returns 2028-03-14.

6. readyOn with toString and 2027-04-10 throws unknown lay.

7. readyOn with hawser and 2027-02-30 throws bad diary.

8. turnsDue with hawser, 2027-04-10 and 2027-04-24 returns 7.

9. turnsDue with hawser, 2027-04-10 and 2027-04-23 returns 6.

10. turnsDue with yarn, 2027-04-10 and 2027-04-09 throws before start.

11. nextTurn with hawser and 2027-04-12 returns 2027-04-14.

12. nextTurn with cable and 2027-04-20 returns 2027-04-24.

13. layLabel with 4 returns green.

14. layLabel with 5 returns setting.

15. layLabel with 20 returns tarred.

16. layLabel with 21 returns shipped.

17. layLabel with 1.5 throws bad age.

18. layLabel with 0 returns green.

19. layLabel with 11 returns setting.

20. layLabel with 12 returns tarred.

21. turnsDue with yarn, 2027-04-10 and 2027-04-17 returns 7.