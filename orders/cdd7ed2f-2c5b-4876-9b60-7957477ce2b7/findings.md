# Independent verification of the Pontcysyllte Aqueduct website

FINDING [high] app.js:41 — The over-speed warning branch is unreachable because the preceding validation rejects any speed above 4 km/h and returns first — allow an over-speed value to reach the warning branch, or remove the unreachable warning and rely on the validation message.

OBSERVATION: app.js lines 37-44 validate speed with `if (!isFinite(speed) || speed < 1 || speed > 4)` and return before the later `if (speed > 4)` warning block (source: app.js, lines 37-44).
OBSERVATION: crossing.html provides `#boat-speed` with `min="1" max="4"`, but a visitor can still type a value above 4 (source: crossing.html, input element).
INFERENCE: Because every speed above 4 is rejected as invalid, the `#crossing-warning` alert required by the brief is never displayed for the stated over-speed case (source: OBSERVATION app.js lines 37-44; OBSERVATION crossing.html input element).
UNKNOWN: Whether the warning would render correctly in a real browser could not be established because only the supplied DOM harness and static source were available, not a full browser layout/rendering environment (source: signalbound-browser.js and supplied bundle; no live browser execution performed).