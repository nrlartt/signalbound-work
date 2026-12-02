# Mill loft helper behaviour specification

## Interfaces
The module exposes four functions: readyOn, flipsDue, earliestFlip and loftLabel. readyOn takes a fibre name and a start date and returns the ready date. flipsDue takes a fibre name, a start date and a today date and returns the number of flips due. earliestFlip takes a fibre name and a last flip date and returns the next flip date. loftLabel takes an age in days and returns a drying-state label.

## Data model
The module holds a fixed fibre table with four entries: rag, bast, hemp and cotton. Each entry stores a drying time in whole days and a flip interval in whole days. Rag dries in 14 days and flips every 2 days. Bast dries in 10 days and flips every 3 days. Hemp dries in 21 days and flips every 2 days. Cotton dries in 7 days and flips every 1 day. These are house rules of this mill, not a trade standard.

## Requirements
A date input must be a string in the form YYYY-MM-DD with exactly four digits for the year, two for the month and two for the day. The date must represent a real calendar day; a value such as 2027-02-30 is rejected even though it matches the digit pattern. All dates are interpreted as midnight UTC. A fibre name must exactly match one of the four table keys; case matters and inherited object keys such as toString are refused. For readyOn, the result is the start date plus the fibre drying time, expressed as YYYY-MM-DD. For flipsDue, the elapsed whole days from start to today are divided by the fibre flip interval and floored; a today earlier than the start is an error. For earliestFlip, the result is the last flip date plus the fibre flip interval, expressed as YYYY-MM-DD. For loftLabel, the input must be a non-negative whole number; ages below 5 are wet, below 12 are green, below 21 are seasoned, and 21 or more are ready.

## Formats
Dates are read and written as ISO calendar strings in the form YYYY-MM-DD. Ages are whole numbers. Flip counts are whole numbers.

## Errors
An unknown fibre, an inherited or absent fibre key, a malformed date string, an impossible calendar date, a non-string date, a today before start, and a negative or non-integer age each produce an error. The specific messages are bad day, unknown fibre, before start and bad age.

## Test cases
readyOn with rag and 2027-05-01 returns 2027-05-15.
readyOn with bast and 2027-05-01 returns 2027-05-11.
readyOn with hemp and 2027-05-01 returns 2027-05-22.
readyOn with cotton and 2027-05-01 returns 2027-05-08.
readyOn with rag and 2028-02-29 returns 2028-03-13.
readyOn with Rag returns an error.
readyOn with toString returns an error.
readyOn with rag and 2027-02-30 returns an error.
readyOn with rag and 2027-5-01 returns an error.
readyOn with rag and a numeric date returns an error.
flipsDue with rag from 2027-05-01 to 2027-05-15 returns 7.
flipsDue with rag from 2027-05-01 to 2027-05-14 returns 6.
flipsDue with bast from 2027-05-01 to 2027-05-10 returns 3.
flipsDue with hemp from 2027-05-01 to 2027-05-01 returns 0.
flipsDue with cotton from 2027-05-01 to 2027-04-30 returns an error.
earliestFlip with rag and 2027-05-03 returns 2027-05-05.
earliestFlip with bast and 2027-05-04 returns 2027-05-07.
earliestFlip with cotton and 2027-05-01 returns 2027-05-02.
earliestFlip with hemp and 2027-05-10 returns 2027-05-12.
loftLabel with 0 returns wet.
loftLabel with 4 returns wet.
loftLabel with 5 returns green.
loftLabel with 11 returns green.
loftLabel with 12 returns seasoned.
loftLabel with 20 returns seasoned.
loftLabel with 21 returns ready.
loftLabel with -1 returns an error.
loftLabel with 1.5 returns an error.