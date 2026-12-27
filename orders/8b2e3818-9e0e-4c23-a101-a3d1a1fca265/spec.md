# Specification

## Interfaces

- Provide one public function that classifies coincidence triggers from an ordered-in-time collection of pulses, a coincidence window length, and a minimum distinct-channel threshold.
- The function returns a collection of trigger records.
- The function must not mutate the caller-provided pulse collection.
- Inputs must be validated before classification.

## Data model

- Pulse: a record containing a numeric time value, a channel identifier, and an outer-veto boolean flag.
- Trigger: a record containing a start time, a pulse count, and a vetoed boolean flag.
- Start time is the time of the first pulse in the accepted cluster.
- Pulse count is the total number of pulses included in the accepted cluster.
- Vetoed is true when any pulse in the accepted cluster has the outer-veto flag set to true.

## Requirements

- Sort pulses numerically by time in ascending order without mutating the caller-provided collection.
- Form non-overlapping coincidence clusters using an inclusive window boundary measured from the cluster start time.
- Include a pulse in the current cluster when its time is no later than the cluster start plus the window length.
- Qualify a cluster as a trigger only when it contains at least the required number of distinct channel identifiers.
- Count distinct channel identifiers by value, not by total pulse count.
- Mark a trigger as vetoed when any pulse in the cluster has the outer-veto flag set to true.
- Do not emit overlapping or duplicate triggers for the same pulse sequence.
- Reject invalid inputs cleanly rather than producing misleading results.
- The delivered module and test must use the required names pmt-trigger.mjs and pmt-trigger.test.mjs, and package exports, imports, and usage documentation must reference those required names.

## Formats

- Time values and window length are numeric nanosecond values.
- The minimum distinct-channel threshold is a positive integer.
- Channel identifiers are compared for distinctness by their value.
- The outer-veto flag is a boolean.
- The delivered project is a Node.js ES module package compatible with Node 22 or newer and tested with the Node native test runner.

## Errors

- Reject when the pulses input is not a collection.
- Reject when the window length is not a finite non-negative number.
- Reject when the minimum distinct-channel threshold is not a positive integer.
- Reject malformed pulse records that prevent safe validation of required pulse fields.
- The exact error type and message text for malformed pulse records are an open question unless constrained by later implementation choices.

## Test cases

- Numeric ordering: pulses with times that would sort incorrectly under lexicographic comparison produce a trigger based on numeric ascending order.
- No mutation: the caller-provided pulse collection is unchanged after classification.
- Inclusive boundary: a pulse exactly at the window boundary is included in the cluster.
- Distinct channels: repeated channel identifiers do not satisfy a distinct-channel threshold.
- Non-overlapping clusters: pulses are not duplicated across emitted triggers.
- Veto propagation: a cluster containing any outer-veto pulse produces a vetoed trigger.
- Below threshold: a cluster with fewer than the required distinct channels produces no trigger.
- Invalid inputs: non-collection pulses input, invalid window length, and invalid minimum distinct-channel threshold are rejected.
- Path compliance: the delivered module, test, package export, and usage documentation reference the required pmt-trigger names.
