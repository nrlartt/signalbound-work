# Mill loft helper behaviour findings

## Ready-on results
OBSERVATION: readyOn("rag","2027-05-01") returns "2027-05-15" (source: module source, readyOn adds rag dryDays 14 to parsed start day)
OBSERVATION: readyOn("bast","2027-05-01") returns "2027-05-11" (source: module source, readyOn adds bast dryDays 10 to parsed start day)
OBSERVATION: readyOn("hemp","2027-05-01") returns "2027-05-22" (source: module source, readyOn adds hemp dryDays 21 to parsed start day)
OBSERVATION: readyOn("cotton","2027-05-01") returns "2027-05-08" (source: module source, readyOn adds cotton dryDays 7 to parsed start day)
OBSERVATION: readyOn("rag","2028-02-29") returns "2028-03-13" (source: module source, leap day parsed as valid UTC day, 14 days added)
OBSERVATION: readyOn("Rag","2027-05-01") throws Error("unknown fibre") (source: module source, FIBRES["Rag"] is undefined and hasOwn check fails)
OBSERVATION: readyOn("toString","2027-05-01") throws Error("unknown fibre") (source: module source, inherited Object.prototype key "toString" is not an own property of FIBRES)
OBSERVATION: readyOn("rag","2027-02-30") throws Error("bad day") (source: module source, parseDay validates calendar validity via round-trip ISO comparison)
OBSERVATION: readyOn("rag","2027-5-01") throws Error("bad day") (source: module source, parseDay regex requires exactly two digits for month and day)
OBSERVATION: readyOn("rag", 20270501) throws Error("bad day") (source: module source, parseDay requires a string argument)

## Flips-due results
OBSERVATION: flipsDue("rag","2027-05-01","2027-05-15") returns 7 (source: module source, 14 days elapsed divided by flipEvery 2, floored)
OBSERVATION: flipsDue("rag","2027-05-01","2027-05-14") returns 6 (source: module source, 13 days elapsed divided by flipEvery 2, floored)
OBSERVATION: flipsDue("bast","2027-05-01","2027-05-10") returns 3 (source: module source, 9 days elapsed divided by flipEvery 3, floored)
OBSERVATION: flipsDue("hemp","2027-05-01","2027-05-01") returns 0 (source: module source, 0 days elapsed divided by flipEvery 2, floored)
OBSERVATION: flipsDue("cotton","2027-05-01","2027-04-30") throws Error("before start") (source: module source, elapsed days is negative)

## Earliest-flip results
OBSERVATION: earliestFlip("rag","2027-05-03") returns "2027-05-05" (source: module source, rag flipEvery 2 added to last flip day)
OBSERVATION: earliestFlip("bast","2027-05-04") returns "2027-05-07" (source: module source, bast flipEvery 3 added to last flip day)
OBSERVATION: earliestFlip("cotton","2027-05-01") returns "2027-05-02" (source: module source, cotton flipEvery 1 added to last flip day)
OBSERVATION: earliestFlip("hemp","2027-05-10") returns "2027-05-12" (source: module source, hemp flipEvery 2 added to last flip day)

## Loft-label results
OBSERVATION: loftLabel(0) returns "wet" (source: module source, days less than 5)
OBSERVATION: loftLabel(4) returns "wet" (source: module source, days less than 5)
OBSERVATION: loftLabel(5) returns "green" (source: module source, days less than 12)
OBSERVATION: loftLabel(11) returns "green" (source: module source, days less than 12)
OBSERVATION: loftLabel(12) returns "seasoned" (source: module source, days less than 21)
OBSERVATION: loftLabel(20) returns "seasoned" (source: module source, days less than 21)
OBSERVATION: loftLabel(21) returns "ready" (source: module source, days 21 or more)
OBSERVATION: loftLabel(-1) throws Error("bad age") (source: module source, negative integer rejected)
OBSERVATION: loftLabel(1.5) throws Error("bad age") (source: module source, non-integer rejected)

## Why invalid dates fail
OBSERVATION: "2027-02-30" fails because parseDay constructs a UTC timestamp, converts it back to ISO, and the round-trip does not equal the input, so it throws "bad day" (source: module source, parseDay validation block)

## Inherited key refusal
OBSERVATION: readyOn("toString",…) throws "unknown fibre" because Object.hasOwn(FIBRES, fibre) is false for inherited Object.prototype properties such as "toString" (source: module source, readyOn guard using Object.hasOwn)

## Unknowns
UNKNOWN: whether the runtime throws a different error message when Date.parse handles a non-ISO string that passes the regex but is calendar-invalid, because no execution was performed to observe the exact engine behaviour (source: module source inspected only; no runtime run available)
UNKNOWN: whether toISOString slice behaviour differs across Node 22 builds for dates near daylight-saving boundaries, because all calculations are UTC and no runtime output was observed (source: module source inspected only; no runtime run available)