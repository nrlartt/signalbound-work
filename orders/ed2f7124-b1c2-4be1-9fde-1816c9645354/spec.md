# spec.md

## Interfaces

The module exports four functions:
- `readyOn(style, madeIso)` returns an ISO date string (YYYY-MM-DD) representing the earliest date the cheese can be first sampled, or throws an error
- `turnsDue(style, madeIso, todayIso)` returns the number of turn events due, or throws an error
- `ageLabel(days)` returns a string label (
  "fresh" if days < 30,
  "young" if 30 <= days < 120,
  "mature" if 120 <= days < 365,
  "extra-aged" if days >= 365,
  or throws an error)
- `parseDay(iso)` is an internal function not part of the public API; it validates and parses an ISO date string

## Data model

### Styles
The module defines four cheese styles with associated ageing rules:
- `tomme`: minimum 60 days ageing, turn every 7 days
- `alpine`: minimum 180 days ageing, turn every 3 days
- `blue`: minimum 90 days ageing, turn every 0 days (no turns)
- `washed`: minimum 45 days ageing, turn every 2 days

### Date format
All date functions accept and return dates in YYYY-MM-DD format (ISO local date string).

### Age days
The `ageLabel` function takes a non-negative integer number of days.

## Requirements

1. `readyOn(style, madeIso)` shall return a date string ISO format YYYY-MM-DD computed as: parseDay(madeIso) + minDays * 86400 seconds, converted back to date.
2. `readyOn` shall throw "unknown style" if the style is not one of: tomme, alpine, blue, washed (case-sensitive).
3. `readyOn` shall throw "bad date" if madeIso is not a valid calendar date (e.g., 2027-02-30).
4. `readyOn` shall use Object.hasOwn to guard against inherited object keys when checking style validity.
5. `turnsDue(style, madeIso, todayIso)` shall return Math.floor((parseDay(todayIso) - parseDay(madeIso)) / turnEvery) for styles with turnEvery > 0.
6. `turnsDue` shall return 0 if turnEvery === 0 (blue style) or if todayIso equals madeIso.
7. `turnsDue` shall throw "before make date" if todayIso is before madeIso.
8. `turnsDue` shall throw "unknown style" if style is not valid.
9. `turnsDue` shall use Object.hasOwn to guard against inherited object keys.
10. `ageLabel(days)` shall return "fresh" for integer days < 30.
11. `ageLabel(days)` shall return "young" for integer days >= 30 and < 120.
12. `ageLabel(days)` shall return "mature" for integer days >= 120 and < 365.
13. `ageLabel(days)` shall return "extra-aged" for integer days >= 365.
14. `ageLabel` shall throw "bad age" if days is not an integer or is negative.

## Formats

### Input format
- Date strings must be in YYYY-MM-DD format with exactly two digits for month and day.
- Invalid dates like 2027-02-30 shall be rejected.

### Output format
- `readyOn` returns a date string in YYYY-MM-DD format.
- `turnsDue` returns a non-negative integer.
- `ageLabel` returns one of: "fresh", "young", "mature", "extra-aged".

## Errors

- "unknown style": thrown when an unrecognized cheese style is provided.
- "bad date": thrown when the madeIso argument to readyOn is not a valid calendar date.
- "before make date": thrown when todayIso is before madeIso in turnsDue.
- "bad age": thrown when days argument to ageLabel is not an integer or is negative.

## Test cases

1. readyOn("tomme", "2027-01-01") === "2027-03-01"
2. readyOn("alpine", "2027-01-01") === "2027-06-28"
3. readyOn("blue", "2027-01-01") === "2027-03-31"
4. readyOn("washed", "2027-01-01") === "2027-02-15"
5. readyOn("tomme", "2027-02-30") throws "bad date"
6. readyOn("Tomme", "2027-01-01") throws "unknown style"
7. readyOn("toString", "2027-01-01") throws "unknown style"
8. turnsDue("tomme", "2027-01-01", "2027-01-15") returns 1
9. turnsDue("alpine", "2027-01-01", "2027-01-01") returns 0
10. turnsDue("blue", "2027-01-01", "2027-06-01") returns 0
11. turnsDue("washed", "2027-01-01", "2027-01-01") returns 0
12. turnsDue("tomme", "2027-01-01", "2026-12-31") throws "before make date"
13. ageLabel(0) returns "fresh"
14. ageLabel(29) returns "fresh"
15. ageLabel(30) returns "young"
16. ageLabel(119) returns "young"
17. ageLabel(120) returns "mature"
18. ageLabel(364) returns "mature"
19. ageLabel(365) returns "extra-aged"
20. ageLabel(-1) throws "bad age"
21. ageLabel(1.5) throws "bad age"
22. readyOn("tomme", {}) or readyOn with inherited prototype key should be guarded against via Object.hasOwn
23. turnsDue with style having inherited keys should be guarded against via Object.hasOwn
24. The module shall reject style arguments that are not own properties of the STYLES object, preventing prototype pollution attacks