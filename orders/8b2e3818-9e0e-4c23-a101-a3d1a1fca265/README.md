# pmt-trigger-classifier

A Node.js ES module that classifies non-overlapping coincidence trigger clusters from a time-ordered collection of pulse records. This implementation was written from `spec.md` only.

## Module

- Implementation: `src/pmt-trigger.mjs`
- Tests: `test/pmt-trigger.test.mjs`
- Package export: `./src/pmt-trigger.mjs` (as declared in `package.json`)

## Usage

Import the public function from the `pmt-trigger.mjs` module:

```js
import { classifyCoincidenceTriggers } from './src/pmt-trigger.mjs';

const pulses = [
  { time: 0, channel: 'A', outerVeto: false },
  { time: 5, channel: 'B', outerVeto: false },
  { time: 12, channel: 'A', outerVeto: true },
];

const triggers = classifyCoincidenceTriggers(pulses, 10, 2);
// [
//   { startTime: 0, pulseCount: 2, vetoed: false }
// ]
```

Inputs:
- `pulses`: an array of pulse records `{ time, channel, outerVeto }`
- `windowLengthNs`: finite non-negative coincidence window length in nanoseconds
- `minDistinctChannels`: positive integer minimum distinct-channel threshold

Output:
- An array of trigger records `{ startTime, pulseCount, vetoed }`

## Run / test commands

Run command: `npm start` (not provided; this is a library-only module with no start script).

Test command: `npm test` (runs the package test script: `node --test`).

## What this implementation cannot do

- It does not provide a CLI, server, or runtime application (no `npm start` script is included).
- It does not read detector files, streams, hardware, or network input.
- It does not persist results or emit any output format beyond the returned trigger collection.
- It does not make any claim of comparison, parity, or verification against an original system.

## Open questions (specification left open)

- The exact error type and message text for malformed pulse records are not specified. This implementation rejects malformed records with a `TypeError` and a descriptive message.
- The specification requires channel identifiers to be compared for distinctness by value but does not constrain channel identifier types. This implementation treats any defined `channel` property as an identifier and uses JavaScript `Set` semantics for distinctness.
- The specification requires rejecting when pulses input is not a collection but does not enumerate all accepted collection types. This implementation accepts arrays (`Array.isArray`).
- The specification does not define whether pulse times may be negative or fractional. This implementation accepts any finite numeric time value.
- The specification does not define behavior for an empty pulse collection. This implementation returns an empty trigger collection.
