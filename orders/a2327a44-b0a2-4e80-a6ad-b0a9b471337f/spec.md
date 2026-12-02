# Specification

## Interfaces

The module exposes four functions.

readyOn takes a lay name and a start date in ISO form and returns a ready date in ISO form.

turnsDue takes a lay name, a start date and a today date in ISO form and returns a whole number of due turns.

nextTurn takes a lay name and a last turn date in ISO form and returns the next turn date in ISO form.

layLabel takes a whole number of days and returns one of four labels.

## Data model

A lay is identified by a case-sensitive name drawn from a fixed set. Each lay has two numeric parameters: a set-in-days value and an every-in-days value. The fixed set maps hawser to fourteen and two, shroud to twenty-one and three, cable to twenty-eight and four, and yarn to seven and one.

Dates are calendar dates expressed as ISO strings in the form YYYY-MM-DD. Ages are whole numbers of days.

## Requirements

1. readyOn must accept only lay names that are own properties of the fixed lay set; inherited names such as toString must be rejected.
2. readyOn must accept only start dates that match the strict ISO form YYYY-MM-DD with exactly four digit year, two digit month and two digit day.
3. readyOn must reject dates that do not represent a real calendar day, such as February thirtieth.
4. readyOn must reject non-string start arguments.
5. readyOn must add the lay's set-in-days value to the start date at UTC midnight and return the resulting date as an ISO string.
6. turnsDue must accept only lay names from the fixed set and reject all others.
7. turnsDue must accept only start and today dates in the strict ISO form.
8. turnsDue must reject a today date earlier than the start date.
9. turnsDue must return zero when the every-in-days value is zero.
10. turnsDue must otherwise return the whole number of complete every-in-days intervals between start and today at UTC midnight.
11. nextTurn must accept only lay names from the fixed set and reject all others.
12. nextTurn must accept only last turn dates in the strict ISO form.
13. nextTurn must add the lay's every-in-days value to the last turn date at UTC midnight and return the resulting date as an ISO string.
14. layLabel must accept only whole numbers greater than or equal to zero and reject negative numbers and non-integers.
15. layLabel must return green for ages from zero to four inclusive.
16. layLabel must return setting for ages from five to eleven inclusive.
17. layLabel must return tarred for ages from twelve to twenty inclusive.
18. layLabel must return shipped for ages of twenty-one or more.

## Formats

Input dates are strings in the form YYYY-MM-DD. Output dates are strings in the same form. Ages are integers. Turn counts are integers. Lay names are case-sensitive strings.

## Errors

Invalid lay names produce an unknown lay error. Invalid date strings or non-string dates produce a bad diary error. A today date before the start date produces a before start error. Negative or non-integer ages produce a bad age error.

## Test cases

readyOn hawser 2027-04-10 returns 2027-04-24.
readyOn shroud 2027-04-10 returns 2027-05-01.
readyOn cable 2027-04-10 returns 2027-05-08.
readyOn yarn 2027-04-10 returns 2027-04-17.
readyOn hawser 2028-02-29 returns 2028-03-14.
readyOn Hawser 2027-04-10 throws unknown lay.
readyOn toString 2027-04-10 throws unknown lay.
readyOn hawser 2027-02-30 throws bad diary.
readyOn hawser 2027-4-10 throws bad diary.
readyOn hawser 20270410 throws bad diary.
turnsDue hawser 2027-04-10 2027-04-24 returns 7.
turnsDue hawser 2027-04-10 2027-04-23 returns 6.
turnsDue shroud 2027-04-10 2027-04-19 returns 3.
turnsDue cable 2027-04-10 2027-04-10 returns 0.
turnsDue yarn 2027-04-10 2027-04-09 throws before start.
nextTurn hawser 2027-04-12 returns 2027-04-26.
nextTurn shroud 2027-04-10 returns 2027-05-01.
nextTurn yarn 2027-04-10 returns 2027-04-17.
nextTurn cable 2027-04-20 returns 2027-05-18.
layLabel 0 returns green.
layLabel 4 returns green.
layLabel 5 returns setting.
layLabel 11 returns setting.
layLabel 12 returns tarred.
layLabel 20 returns tarred.
layLabel 21 returns shipped.
layLabel -1 throws bad age.
layLabel 1.5 throws bad age.