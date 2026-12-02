# spec.md — Rookhaven Clockworks Regulation Helper
## Interfaces

The module exports the following functions. Each function accepts the documented arguments and returns values or throws errors as described.

- dueOn(caliber, startIso) → string
  Returns an ISO date string (YYYY‑MM‑DD) representing the service due date. Throws "unknown caliber" if the caliber name is not an own key of the CALIBERS object. Throws "bad calendar" if startIso is not a valid calendar string matching YYYY‑MM‑DD.

- checksDue(caliber, startIso, todayIso) → number
  Returns the number of full checkEvery intervals that have elapsed since startIso up to and including todayIso. Throws "unknown caliber" if the caliber name is invalid. Throws "before start" if todayIso is before startIso. Throws "bad calendar" if either date string is invalid.

- nextCheck(caliber, lastCheckIso) → string
  Returns an ISO date string (YYYY‑MM‑DD) representing the next check date after lastCheckIso. Throws "unknown caliber" if the caliber name is invalid. Throws "bad calendar" if lastCheckIso is invalid.

- rateLabel(spd) → string
  Returns a rate band label: "fast" if spd < -20, "in-beat" if -20 ≤ spd ≤ 20, "slow" if 21 ≤ spd ≤ 60, "errant" if spd > 60. Throws "bad rate" if spd is not an integer.

## Data model

CALIBERS is an object with four own properties: carriage, longcase, marine, lantern. Each property value is an object with two integer fields:
  - serviceDays: the number of days after which a service is due.
  - checkEvery: the interval in days between routine checks.

The module does not expose CALIBERS directly; it is internal state. Caliber names are case‑sensitive and must match an own property key of CALIBERS exactly.

## Requirements

1. dueOn validates that caliber is an own key of CALIBERS using Object.hasOwn; if not, it throws "unknown caliber".
2. dueOn validates that startIso matches the pattern /^\d{4}-\d{2}-\d{2}$/ and that the parsed date round‑trips through Date.parse and new Date; if not, it throws "bad calendar".
3. dueOn adds serviceDays * 86400 seconds to the parsed start timestamp and returns the resulting date in YYYY‑MM‑DD format.
4. checksDue validates caliber and both date strings; if todayIso is before startIso it throws "before start". If checkEvery is 0 it returns 0. Otherwise it returns Math.floor((today - start) / 86400 / checkEvery).
5. nextAdd validates caliber and lastCheckIso; it adds checkEvery * 86400 seconds to the parsed timestamp and returns YYYY‑MM‑DD.
6. rateLabel validates that spd is an integer using Number.isInteger; if not, it throws "bad rate". It then returns the label based on the stated thresholds.
7. All thrown errors are strings; callers should expect Error objects with message property matching the documented texts.

## Formats

- Date strings: must be exactly YYYY‑MM‑DD (four-digit year, two-digit month, two-digit day, hyphens). "2027-6-01" is rejected because the regex requires two-digit month and day. "2027-02-30" is rejected because the round‑trip through Date.parse/Date.toISOString does not produce the same string — February 30 does not exist.
- Rate label input: must be an integer. Floats, strings, and other types throw "bad rate".
- Caliber name: must be a string that is an own property key of the CALIBERS object (case‑sensitive).

## Errors

- "unknown caliber": thrown when the caliber name is not an own key of CALIBERS.
- "bad calendar": thrown when a date string does not match the YYYY‑MM‑DD pattern or does not round‑trip through Date.parse/Date.toISOString.
- "before start": thrown by checksDue when todayIso is earlier than startIso.
- "bad rate": thrown by rateLabel when the speed argument is not an integer.

## Test cases

The following test cases verify the documented behaviour. Each case states the expected function, arguments, and expected result or error.

1. dueOn("carriage","2027-06-01") → "2028-06-01"
2. dueOn("longcase","2027-06-01") → "2029-06-01"
3. dueOn("marine","2027-06-01") → "2028-12-01"
4. dueOn("lantern","2027-06-01") → "2028-09-30"
5. dueOn("carriage","2028-02-29") → "2029-02-28"
6. dueOn("Carriage",…) → throws "unknown caliber"
7. dueOn("toString",…) → throws "unknown caliber"
8. dueOn("carriage","2027-02-30") → throws "bad calendar"
9. dueOn("carriage","2027-6-01") → throws "bad calendar"
10. dueOn("carriage", 20270601) → throws "bad calendar"
11. checksDue("carriage","2027-06-01","2027-07-01") → 1
12. checksDue("carriage","2027-06-01","2027-06-30") → 0
13. checksDue("longcase","2027-06-01","2027-08-30") → 2
14. checksDue("marine","2027-06-01","2027-06-01") → 0
15. checksDue("lantern","2027-06-01","2027-05-31") → throws "before start"
16. nextCheck("carriage","2027-06-15") → "2027-07-15"
17. nextCheck("longcase","2027-06-01") → "2027-08-30"
18. nextCheck("marine","2027-06-01") → "2027-06-15"
19. nextCheck("lantern","2027-07-01") → "2027-09-29"
20. rateLabel(-21) → "fast"
21. rateLabel(-20) → "in-beat"
22. rateLabel(0) → "in-beat"
23. rateLabel(20) → "in-beat"
24. rateLabel(21) → "slow"
25. rateLabel(60) → "slow"
26. rateLabel(61) → "errant"
27. rateLabel(1.5) → throws "bad rate"
28. rateLabel("0") → throws "bad rate"
29. checksDue("marine","2027-06-01","2027-06-01") → 0
30. checksDue("lantern","2027-06-01","2027-05-31") → throws "before start"

All test cases should pass when the module is executed in a Node 22+ environment offline, using the provided source code.