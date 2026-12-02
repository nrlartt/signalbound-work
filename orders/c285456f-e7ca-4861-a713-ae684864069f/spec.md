# Regulation helper specification

## Interfaces

The module exports four functions: dueOn, checksDue, nextCheck, and rateLabel. All dates are UTC and use the ISO calendar date form YYYY-MM-DD.

dueOn takes a caliber name and a start date and returns the service due date.

checksDue takes a caliber name, a start date, and a today date, and returns the number of scheduled checks due between those dates.

nextCheck takes a caliber name and a last check date and returns the next check date.

rateLabel takes a whole-number rate and returns a rate band label.

## Data model

There are four calibers: carriage, longcase, marine, and lantern. Each caliber has a service interval in days and a check interval in days. The service interval is carriage 365, longcase 730, marine 547, lantern 1095. The check interval is carriage 30, longcase 90, marine 14, lantern 60.

## Requirements

1. dueOn returns the date obtained by adding the caliber's service interval in days to the start date, using UTC calendar arithmetic.
2. dueOn throws unknown caliber for any caliber name other than the four defined calibers.
3. dueOn throws bad calendar for any start date that is not a valid calendar date in YYYY-MM-DD form.
4. checksDue returns the whole number of check intervals completed between the start date and today, using UTC days.
5. checksDue throws unknown caliber for any caliber name other than the four defined calibers.
6. checksDue throws before start when today is earlier than the start date.
7. nextCheck returns the date obtained by adding the caliber's check interval in days to the last check date, using UTC calendar arithmetic.
8. nextCheck throws unknown caliber for any caliber name other than the four defined calibers.
9. rateLabel returns in-beat for rates from -20 through 20 inclusive.
10. rateLabel returns fast for rates below -20.
11. rateLabel returns slow for rates from 21 through 60 inclusive.
12. rateLabel returns errant for rates above 60.
13. rateLabel throws bad rate when the rate is not a whole number.
14. All date inputs and outputs are in UTC.
15. The four calibers and their day counts are fixed: carriage service 365 check 30, longcase service 730 check 90, marine service 547 check 14, lantern service 1095 check 60.
16. A leap-day start date whose service interval ends on February 28 of the following year returns February 28.
17. A date that does not exist, such as February 30, is rejected.
18. A non-integer rate such as 1.5 is rejected.

## Formats

Dates are strings in the form YYYY-MM-DD, interpreted as midnight UTC. Rates are integers. The due date and next check date are returned as strings in the same YYYY-MM-DD form. The checks due result is a non-negative integer.

## Errors

unknown caliber is thrown for an undefined caliber name in dueOn, checksDue, and nextCheck.
bad calendar is thrown for an invalid or malformed date in dueOn, checksDue, and nextCheck.
before start is thrown by checksDue when today precedes the start date.
bad rate is thrown by rateLabel when the rate is not an integer.

## Test cases

1. dueOn with carriage and start 2027-06-01 returns 2028-05-31.
2. dueOn with longcase and start 2027-06-01 returns 2029-05-31.
3. dueOn with marine and start 2027-06-01 returns 2028-11-29.
4. dueOn with lantern and start 2027-06-01 returns 2030-05-31.
5. dueOn with carriage and start 2028-02-29 returns 2029-02-28.
6. dueOn with caliber toString and start 2027-06-01 throws unknown caliber.
7. dueOn with carriage and start 2027-02-30 throws bad calendar.
8. checksDue with carriage from 2027-06-01 to 2027-07-01 returns 1.
9. checksDue with carriage from 2027-06-01 to 2027-06-30 returns 0.
10. checksDue with lantern from 2027-06-01 to 2027-05-31 throws before start.
11. nextCheck with carriage and last check 2027-06-15 returns 2027-07-15.
12. nextCheck with marine and last check 2027-06-10 returns 2027-06-24.
13. rateLabel with -20 returns in-beat.
14. rateLabel with -21 returns fast.
15. rateLabel with 60 returns slow.
16. rateLabel with 61 returns errant.
17. rateLabel with 1.5 throws bad rate.
18. dueOn with an undefined caliber such as unknown and start 2027-06-01 throws unknown caliber.