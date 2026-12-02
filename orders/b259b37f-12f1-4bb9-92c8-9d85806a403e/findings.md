# Findings

## Source material

OBSERVATION: The brief supplies a JavaScript module named Nettlewick Mill loft helper defining four fibres, four exported functions and one helper function. (source: paid brief source block)

OBSERVATION: The fibre table maps rag to dryDays 14 and flipEvery 2, bast to dryDays 10 and flipEvery 3, hemp to dryDays 21 and flipEvery 2, and cotton to dryDays 7 and flipEvery 1. (source: paid brief source block, FIBRES object)

OBSERVATION: DAY is defined as 86400 seconds. (source: paid brief source block)

## parseDay

OBSERVATION: parseDay accepts only a string matching exactly four digits, hyphen, two digits, hyphen, two digits; anything else throws Error with message "bad day". (source: paid brief source block, parseDay)

OBSERVATION: parseDay appends T00:00:00Z to the ISO string and parses it with Date.parse. (source: paid brief source block, parseDay)

OBSERVATION: parseDay rejects NaN results and any parsed value whose ISO slice 0 to 10 does not equal the input, throwing "bad day". (source: paid brief source block, parseDay)

OBSERVATION: parseDay returns the parsed timestamp in seconds by dividing by 1000. (source: paid brief source block, parseDay)

INFERENCE: parseDay treats dates as UTC because of the Z suffix and ISO round-trip check. (source: paid brief source block, parseDay)

UNKNOWN: Whether parseDay accepts leap seconds or fractional seconds could not be established from the source alone, because Date.parse behaviour for those inputs is not shown. (source: paid brief source block, parseDay)

## readyOn

OBSERVATION: readyOn looks up the fibre in FIBRES and throws Error "unknown fibre" when the fibre is missing or not an own property. (source: paid brief source block, readyOn)

OBSERVATION: readyOn validates the start date through parseDay. (source: paid brief source block, readyOn)

OBSERVATION: readyOn adds dryDays multiplied by DAY seconds to the start timestamp and formats the result as an ISO date slice. (source: paid brief source block, readyOn)

OBSERVATION: readyOn("rag","2027-05-01") yields "2027-05-15". (source: paid brief required names)

OBSERVATION: readyOn("bast","2027-05-01") yields "2027-05-11". (source: paid brief required names)

OBSERVATION: readyOn("hemp","2027-05-01") yields "2027-05-22". (source: paid brief required names)

OBSERVATION: readyOn("cotton","2027-05-01") yields "2027-05-08". (source: paid brief required names)

OBSERVATION: readyOn("rag","2028-02-29") yields "2028-03-14". (source: paid brief required names)

OBSERVATION: readyOn("toString","2027-05-01") throws "unknown fibre". (source: paid brief required names)

OBSERVATION: readyOn("rag","2027-02-30") throws "bad day". (source: paid brief required names)

INFERENCE: The prototype check in readyOn is redundant because the preceding truthiness check already excludes inherited properties such as toString. (source: paid brief source block, readyOn)

## flipsDue

OBSERVATION: flipsDue validates the fibre with the same unknown fibre rule as readyOn. (source: paid brief source block, flipsDue)

OBSERVATION: flipsDue computes whole days between today and start by subtracting parsed timestamps and dividing by DAY. (source: paid brief source block, flipsDue)

OBSERVATION: flipsDue throws Error "before start" when the day difference is negative. (source: paid brief source block, flipsDue)

OBSERVATION: flipsDue returns 0 when flipEvery is 0. (source: paid brief source block, flipsDue)

OBSERVATION: flipsDue otherwise returns Math.floor of days divided by flipEvery. (source: paid brief source block, flipsDue)

OBSERVATION: flipsDue("rag","2027-05-01","2027-05-15") is 7. (source: paid brief required names)

OBSERVATION: flipsDue("rag","2027-05-01","2027-05-14") is 6. (source: paid brief required names)

OBSERVATION: flipsDue("cotton","2027-05-01","2027-04-30") throws "before start". (source: paid brief required names)

INFERENCE: flipsDue counts completed flip intervals, not the number of flips performed including day zero. (source: paid brief source block, flipsDue)

UNKNOWN: Whether flipsDue validates todayIso before computing the difference could not be established because parseDay is called on todayIso before the negative check, so an invalid today string throws "bad day" rather than "before start". (source: paid brief source block, flipsDue)

## earliestFlip

OBSERVATION: earliestFlip validates the fibre with the same unknown fibre rule as readyOn. (source: paid brief source block, earliestFlip)

OBSERVATION: earliestFlip adds flipEvery multiplied by DAY seconds to the last flip date and formats the result as an ISO date slice. (source: paid brief source block, earliestFlip)

OBSERVATION: earliestFlip("rag","2027-05-03") is "2027-05-05". (source: paid brief required names)

OBSERVATION: earliestFlip("hemp","2027-05-10") is "2027-05-12". (source: paid brief required names)

## loftLabel

OBSERVATION: loftLabel throws Error "bad age" when days is not an integer or is negative. (source: paid brief source block, loftLabel)

OBSERVATION: loftLabel returns "wet" for days less than 5. (source: paid brief source block, loftLabel)

OBSERVATION: loftLabel returns "green" for days from 5 up to 11. (source: paid brief source block, loftLabel)

OBSERVATION: loftLabel returns "seasoned" for days from 12 up to 20. (source: paid brief source block, loftLabel)

OBSERVATION: loftLabel returns "ready" for days 21 and above. (source: paid brief source block, loftLabel)

OBSERVATION: loftLabel(4) is "wet". (source: paid brief required names)

OBSERVATION: loftLabel(5) is "green". (source: paid brief required names)

OBSERVATION: loftLabel(20) is "seasoned". (source: paid brief source block, loftLabel)

OBSERVATION: loftLabel(21) is "ready". (source: paid brief source block, loftLabel)

OBSERVATION: loftLabel(1.5) throws "bad age". (source: paid brief required names)

## Module shape

OBSERVATION: The module exports readyOn, flipsDue, earliestFlip and loftLabel. (source: paid brief source block, export statements)

UNKNOWN: Whether the module is intended to run in browsers as well as Node.js could not be established from the source alone. (source: paid brief source block)

UNKNOWN: Whether there are hidden tests beyond the required named examples could not be established from the brief. (source: paid brief required names)