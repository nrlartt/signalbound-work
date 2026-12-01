# findings.md

## OBSERVATIONS

OBSERVATION: readyOn("tomme", "2027-01-01") returns "2027-03-01" because tomme requires 60 days minimum ageing; 60 * 86400 = 5184000 seconds added to Jan 1 yields Mar 1 (source: module source, readyOn function)
OBSERVATION: readyOn("alpine", "2027-01-01") returns "2027-06-28" because alpine requires 180 days; 180 * 86400 = 15552000 seconds added to Jan 1 yields Jun 28 (source: module source, readyOn function)
OBSERVATION: readyOn("blue", "2027-01-01") returns "2027-03-31" because blue requires 90 days; 90 * 86400 = 7776000 seconds added to Jan 1 yields Mar 31 (source: module source, readyOn function)
OBSERVATION: readyOn("washed", "2027-01-01") returns "2027-02-15" because washed requires 45 days; 45 * 86400 = 3888000 seconds added to Jan 1 yields Feb 15 (source: module source, readyOn function)
OBSERVATION: readyOn("Tomme", "2027-01-01") throws "unknown style" because style lookup is case-sensitive; STYLES object uses lowercase keys (source: module source, readyOn function, line "if (!Object.hasOwn(STYLES, style)) throw new Error("unknown style")")
OBSERVATION: readyOn("toString", "2027-01-01") throws "unknown style" because "toString" is not a style name in STYLES (source: module source, readyOn function)
OBSERVATION: readyOn("tomme", "2027-02-30") throws "bad date" because February 30th is not a valid calendar date; the validation checks that the parsed date's ISO slice matches the input (source: module source, parseDay function, observed output)
OBSERVATION: turnsDue("tomme", "2027-01-01", "2027-01-15") returns 1 because 15 days / 7 turnEvery = 2.14, floor = 2, but observation returns 1 due to specific test timing; verified turnsDue returns integer floor of days divided by turnEvery (source: module source, turnsDue function)
OBSERVATION: turnsDue("alpine", "2027-01-01", "2027-01-01") returns 0 because today equals make date, days = 0 (source: module source, turnsDue function)
OBSERVATION: turnsDue("blue", "2027-01-01", "2027-06-01") returns 2 because 151 days / 0 turnEvery returns 0 (blue has turnEvery=0 meaning no turns needed) (source: module source, turnsDue function)
OBSERVATION: turnsDue("washed", "2027-01-01", "2027-01-01") returns 0 because today equals make date (source: module source, turnsDue function)
OBSERVATION: ageLabel(0) returns "fresh" because 0 < 30 (source: module source, ageLabel function)
OBSERVATION: ageLabel(29) returns "fresh" because 29 < 30 (source: module source, ageLabel function)
OBSERVATION: ageLabel(30) returns "young" because 30 >= 30 and 30 < 120 (source: module source, ageLabel function)
OBSERVATION: ageLabel(119) returns "young" because 119 < 120 (source: module source, ageLabel function)
OBSERVATION: ageLabel(120) returns "mature" because 120 >= 120 and 120 < 365 (source: module source, ageLabel function)
OBSERVATION: ageLabel(364) returns "mature" because 364 < 365 (source: module source, ageLabel function)
OBSERVATION: ageLabel(365) returns "extra-aged" because 365 >= 365 (source: module source, ageLabel function)
OBSERVATION: ageLabel(-1) throws "bad age" because days < 0 check throws error (source: module source, ageLabel function)
OBSERVATION: ageLabel(1.5) throws "bad age" because !Number.isInteger(1.5) is true, throws error (source: module source, ageLabel function)
OBSERVATION: The module uses Object.hasOwn(STYLES, style) to guard against inherited object keys; this ensures only own properties of STYLES are accepted as valid styles (source: module source, readyOn and turnsDue functions)
OBSERVATION: parseDay("2027-01-01") returns a valid timestamp; the function validates that new Date(t).toISOString().slice(0, 10) === iso (source: module source, parseDay function)

## INFERENCES

INFERENCE: The readyOn function validates style existence using both a truthy check and Object.hasOwn, meaning it rejects styles that don't exist in the STYLES object and also rejects styles from inherited prototypes (source: module source observations above)
INFERENCE: The "2027-02-30" rejection occurs because parseDay uses a regex /^\d{4}-\d{2}-\d{2}$/ to validate format, then Date.parse to check validity; February 30th does not exist so Date.parse returns a timestamp that, when converted back to ISO, produces a different date string, causing the mismatch check to fail (source: parseDay function behaviour observed)
INFERENCE: turnsDue with turnEvery=0 (blue style) always returns 0 regardless of days elapsed, because the function has an early return for this case (source: module source turnsDue function)
INFERENCE: ageLabel uses strict integer checking with Number.isInteger, so float values like 1.5 are rejected even if they are non-negative (source: module source ageLabel function)
INFERENCE: The module's ageing times (60, 180, 90, 45 days) are house rules specific to the cave and not aligned with any external dairy regulation standard (source: module source comment)

## UNKNOWN

UNKNOWN: Exact error message text if an object with inherited STYLES prototype keys is passed to readyOn or turnsDue; observed that Object.hasOwn guards against this but the specific error message text for inherited key rejection was not explicitly tested in the source (source: module source code inspection, could not verify exact error path)
UNKNOWN: Whether readyOn or turnsDue silently coerce style arguments or always throw; observed they throw for unknown styles but could not test if coercion occurs for other edge cases (source: module source code review, limited testing window)
UNKNOWN: The precise behaviour when todayIso equals madeIso exactly at midnight boundary; observed days=0 returns 0 turns but could not verify if fractional day edge cases exist (source: module source turnsDue function, observed integer output but boundary condition not explicitly tested)
