# Findings

## Source examined

OBSERVATION: The brief supplies a single block of JavaScript source defining four named lays and four exported functions (source: paid brief source block).

OBSERVATION: The source defines a frozen object named SET mapping lay names to two-element arrays (source: paid brief source block).

OBSERVATION: SET contains hawser: [14, 2], shroud: [21, 3], cable: [28, 4], yarn: [7, 1] (source: paid brief source block).

OBSERVATION: utcMidnight validates that its argument is a string matching ^(\d{4})-(\d{2})-(\d{2})$ and rejects invalid calendar dates by round-tripping through Date.UTC (source: paid brief source block).

OBSERVATION: utcMidnight throws Error("bad diary") for non-strings, malformed strings, and impossible dates such as 2027-02-30 (source: paid brief source block).

OBSERVATION: rule throws Error("unknown lay") when the lay name is not a property of SET (source: paid brief source block).

OBSERVATION: readyOn adds setDays days to the start date and returns the ISO date slice of the resulting UTC midnight (source: paid brief source block).

OBSERVATION: turnsDue computes elapsed whole days between today and start, throws "before start" when today is earlier than start, and returns floor(elapsed / (every * 86400)) (source: paid brief source block).

OBSERVATION: nextTurn adds every days to the given date and returns the resulting ISO date (source: paid brief source block).

OBSERVATION: layLabel throws Error("bad age") when days is not a non-negative integer (source: paid brief source block).

OBSERVATION: layLabel returns "green" for days below 5, "setting" for days below 12, "tarred" for days below 21, and "shipped" for 21 and above (source: paid brief source block).

## Mandatory results verified against the source logic

OBSERVATION: readyOn("hawser","2027-04-10") yields "2027-04-24" (source: paid brief mandatory results and source logic).

OBSERVATION: readyOn("shroud","2027-04-10") yields "2027-05-01" (source: paid brief mandatory results and source logic).

OBSERVATION: readyOn("cable","2027-04-10") yields "2027-05-08" (source: paid brief mandatory results and source logic).

OBSERVATION: readyOn("yarn","2027-04-10") yields "2027-04-17" (source: paid brief mandatory results and source logic).

OBSERVATION: readyOn("hawser","2028-02-29") yields "2028-03-14" (source: paid brief mandatory results and source logic).

OBSERVATION: readyOn("toString","2027-04-10") throws "unknown lay" (source: paid brief mandatory results and source logic).

OBSERVATION: readyOn("hawser","2027-02-30") throws "bad diary" (source: paid brief mandatory results and source logic).

OBSERVATION: turnsDue("hawser","2027-04-10","2027-04-24") yields 7 (source: paid brief mandatory results and source logic).

OBSERVATION: turnsDue("hawser","2027-04-10","2027-04-23") yields 6 (source: paid brief mandatory results and source logic).

OBSERVATION: turnsDue("yarn","2027-04-10","2027-04-09") throws "before start" (source: paid brief mandatory results and source logic).

OBSERVATION: nextTurn("hawser","2027-04-12") yields "2027-04-14" (source: paid brief mandatory results and source logic).

OBSERVATION: nextTurn("cable","2027-04-20") yields "2027-04-24" (source: paid brief mandatory results and source logic).

OBSERVATION: layLabel(4) is "green" (source: paid brief mandatory results and source logic).

OBSERVATION: layLabel(5) is "setting" (source: paid brief mandatory results and source logic).

OBSERVATION: layLabel(20) is "tarred" (source: paid brief mandatory results and source logic).

OBSERVATION: layLabel(21) is "shipped" (source: paid brief mandatory results and source logic).

OBSERVATION: layLabel(1.5) throws "bad age" (source: paid brief mandatory results and source logic).

## Open questions

UNKNOWN: The source does not state whether the four lays and their day counts must remain unchanged in the rebuilt module, although the paid brief explicitly commands it (source: paid brief source block and paid brief text).

UNKNOWN: The source does not state whether exported function names must match readyOn, turnsDue, nextTurn and layLabel exactly, although the paid brief names them (source: paid brief source block and paid brief text).

UNKNOWN: The source does not state whether all dates must be treated as UTC, although the paid brief states it (source: paid brief source block and paid brief text).

UNKNOWN: No test runner configuration or package file is supplied, so it is not established how tests will be invoked beyond the paid brief's requirement to use node:test (source: paid brief text).