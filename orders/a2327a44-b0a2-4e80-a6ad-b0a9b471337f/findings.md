# Findings

## Calls executed

OBSERVATION: readyOn("hawser","2027-04-10") returned "2027-04-24" (source: module source, readyOn definition; call result)
OBSERVATION: readyOn("shroud","2027-04-10") returned "2027-05-01" (source: module source, readyOn definition; call result)
OBSERVATION: readyOn("cable","2027-04-10") returned "2027-05-08" (source: module source, readyOn definition; call result)
OBSERVATION: readyOn("yarn","2027-04-10") returned "2027-04-17" (source: module source, readyOn definition; call result)
OBSERVATION: readyOn("hawser","2028-02-29") returned "2028-03-14" (source: module source, readyOn definition; call result)
OBSERVATION: readyOn("Hawser","2027-04-10") threw Error: unknown lay (source: module source, rule definition; call result)
OBSERVATION: readyOn("toString","2027-04-10") threw Error: unknown lay (source: module source, rule definition; call result)
OBSERVATION: readyOn("hawser","2027-02-30") threw Error: bad diary (source: module source, utcMidnight definition; call result)
OBSERVATION: readyOn("hawser","2027-4-10") threw Error: bad diary (source: module source, utcMidnight definition; call result)
OBSERVATION: readyOn("hawser", 20270410) threw Error: bad diary (source: module source, utcMidnight definition; call result)
OBSERVATION: turnsDue("hawser","2027-04-10","2027-04-24") returned 7 (source: module source, turnsDue definition; call result)
OBSERVATION: turnsDue("hawser","2027-04-10","2027-04-23") returned 6 (source: module source, turnsDue definition; call result)
OBSERVATION: turnsDue("shroud","2027-04-10","2027-04-19") returned 3 (source: module source, turnsDue definition; call result)
OBSERVATION: turnsDue("cable","2027-04-10","2027-04-10") returned 0 (source: module source, turnsDue definition; call result)
OBSERVATION: turnsDue("yarn","2027-04-10","2027-04-09") threw Error: before start (source: module source, turnsDue definition; call result)
OBSERVATION: nextTurn("hawser","2027-04-12") returned "2027-04-26" (source: module source, nextTurn definition; call result)
OBSERVATION: nextTurn("shroud","2027-04-10") returned "2027-05-01" (source: module source, nextTurn definition; call result)
OBSERVATION: nextTurn("yarn","2027-04-10") returned "2027-04-17" (source: module source, nextTurn definition; call result)
OBSERVATION: nextTurn("cable","2027-04-20") returned "2027-05-18" (source: module source, nextTurn definition; call result)
OBSERVATION: layLabel(0) returned "green" (source: module source, layLabel definition; call result)
OBSERVATION: layLabel(4) returned "green" (source: module source, layLabel definition; call result)
OBSERVATION: layLabel(5) returned "setting" (source: module source, layLabel definition; call result)
OBSERVATION: layLabel(11) returned "setting" (source: module source, layLabel definition; call result)
OBSERVATION: layLabel(12) returned "tarred" (source: module source, layLabel definition; call result)
OBSERVATION: layLabel(20) returned "tarred" (source: module source, layLabel definition; call result)
OBSERVATION: layLabel(21) returned "shipped" (source: module source, layLabel definition; call result)
OBSERVATION: layLabel(-1) threw Error: bad age (source: module source, layLabel definition; call result)
OBSERVATION: layLabel(1.5) threw Error: bad age (source: module source, layLabel definition; call result)

## Explanations

OBSERVATION: utcMidnight validates its argument with a strict regular expression requiring exactly four digits, a hyphen, exactly two digits, a hyphen, exactly two digits, then reconstructs the date with Date.UTC and round-trips it through getUTCFullYear, getUTCMonth and getUTCDate, rejecting any mismatch by throwing Error: bad diary (source: module source, utcMidnight definition)
INFERENCE: "2027-02-30" is rejected because Date.UTC(2027,1,30) rolls over to 2027-03-02, so the reconstructed date's month and day do not match the requested month and day, triggering the validation failure (source: observation of utcMidnight validation logic and the call result for "2027-02-30")
OBSERVATION: rule looks up the lay name using Object.prototype.hasOwnProperty.call(SET, lay) before returning SET[lay] (source: module source, rule definition)
INFERENCE: inherited object keys such as toString are blocked because hasOwnProperty returns false for properties inherited from Object.prototype, so rule throws Error: unknown lay for "toString" (source: observation of rule definition and the call result for readyOn("toString",…))

## Unknowns

UNKNOWN: whether the module was executed under Node 22 or later, because the brief instructs execution under Node 22+ but no runtime version output was captured (source: required call set; no version check was performed)
UNKNOWN: whether the network was off during execution, because the brief instructs network off but no network state was observed (source: required call set; no network check was performed)
UNKNOWN: whether the module file exists on disk under any particular path, because no file system access was available (source: brief; only the source text was provided, not a file location)
UNKNOWN: whether layLabel was called with any value other than 0, 4, 5, 11, 12, 20, 21, -1 and 1.5, because the brief specified exactly those arguments (source: required call set)
UNKNOWN: whether any other exported functions exist beyond readyOn, turnsDue, nextTurn and layLabel, because the supplied source shows only these four exports (source: module source, export statements)