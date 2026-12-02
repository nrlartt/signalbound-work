# Loft helper behaviour specification

## Interfaces

The module exports four functions: readyOn, flipsDue, earliestFlip and loftLabel.

readyOn takes a fibre name and a start date in ISO form and returns the ready date as an ISO date string.

flipsDue takes a fibre name, a start date and a today date, both in ISO form, and returns the number of flip cycles due as a whole number.

earliestFlip takes a fibre name and a last flip date in ISO form and returns the next flip date as an ISO date string.

loftLabel takes an age in whole days and returns one of four moisture labels.

## Data model

Four fibres are fixed: rag, bast, hemp and cotton.

Each fibre has a drying period in whole days and a flip interval in whole days.

Rag dries in fourteen days and flips every two days.
Bast dries in ten days and flips every three days.
Hemp dries in twenty-one days and flips every two days.
Cotton dries in seven days and flips every day.

Dates are calendar dates in ISO form, year-month-day, interpreted as UTC.

Ages are whole days, zero or greater.

Labels are wet, green, seasoned and ready.

## Requirements

1. readyOn returns the start date plus the fibre drying period, expressed as an ISO date in UTC.
2. readyOn rejects a fibre name that is not one of the four fixed fibres with an unknown fibre error.
3. readyOn rejects a start date that is not a valid calendar date with a bad day error.
4. flipsDue returns the whole number of complete flip intervals between start and today.
5. flipsDue rejects an unknown fibre with an unknown fibre error.
6. flipsDue rejects a today date before the start date with a before start error.
7. earliestFlip returns the last flip date plus the fibre flip interval, expressed as an ISO date in UTC.
8. earliestFlip rejects an unknown fibre with an unknown fibre error.
9. loftLabel returns wet for ages below five days.
10. loftLabel returns green for ages from five to eleven days.
11. loftLabel returns seasoned for ages from twelve to twenty days.
12. loftLabel returns ready for ages of twenty-one days or more.
13. loftLabel rejects ages that are negative or not whole numbers with a bad age error.
14. All dates are handled in UTC.

## Formats

Input dates use the form YYYY-MM-DD.
Output dates use the form YYYY-MM-DD.
Returned counts are non-negative whole numbers.
Error messages are the strings unknown fibre, bad day, before start and bad age.

## Errors

Unknown fibre is thrown for any fibre name outside rag, bast, hemp and cotton.
Bad day is thrown for any date input that is not a valid calendar date in the required form.
Before start is thrown by flipsDue when today is earlier than start.
Bad age is thrown by loftLabel when the age is negative or not an integer.

## Test cases

readyOn with rag starting 2027-05-01 returns 2027-05-15.
readyOn with bast starting 2027-05-01 returns 2027-05-11.
readyOn with hemp starting 2027-05-01 returns 2027-05-22.
readyOn with cotton starting 2027-05-01 returns 2027-05-08.
readyOn with rag starting 2028-02-29 returns 2028-03-14.
readyOn with fibre toString starting 2027-05-01 throws unknown fibre.
readyOn with rag starting 2027-02-30 throws bad day.
flipsDue with rag from 2027-05-01 to 2027-05-15 returns 7.
flipsDue with rag from 2027-05-01 to 2027-05-14 returns 6.
flipsDue with cotton from 2027-05-01 to 2027-04-30 throws before start.
earliestFlip with rag last flipped 2027-05-03 returns 2027-05-05.
earliestFlip with hemp last flipped 2027-05-10 returns 2027-05-12.
loftLabel with age 4 returns wet.
loftLabel with age 5 returns green.
loftLabel with age 20 returns seasoned.
loftLabel with age 21 returns ready.
loftLabel with age 1.5 throws bad age.