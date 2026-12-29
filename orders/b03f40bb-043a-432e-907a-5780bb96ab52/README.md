# Pond Planner

A small ES module library for planning brine transfers across ponds.

## Usage

```js
import planPondTransfers from './src/pond-planner.mjs';

const result = planPondTransfers(6, [
  { name: 'A', stage: 2, capacityLiters: 10, currentLiters: 4, evapFraction: 0.1, draining: false },
  { name: 'B', stage: 1, capacityLiters: 5, currentLiters: 1, evapFraction: 0.2, draining: false }
]);

console.log(result.steps);
console.log(result.leftoverLiters);
```

## Run tests

Run the tests with:

`npm test`

## What this implementation does

- Accepts a brine volume in liters and an array of pond descriptions.
- Processes ponds in ascending numeric `stage` order.
- Skips ponds whose `draining` value is exactly `true`.
- Computes free volume as `capacityLiters - currentLiters`, clamped to never be negative.
- Moves the lesser of remaining brine and free volume for each eligible pond.
- Computes `afterEvapLiters` as moved liters multiplied by `1 - evapFraction`.
- Subtracts moved liters (not after-evaporation liters) from remaining brine.
- Stops when no brine remains to move.
- Returns `{ steps, leftoverLiters }` without mutating the input array or pond objects.

## Open questions / limitations

- The specification does not define the exact exported function name; this module exports `planPondTransfers` as the default and also provides named aliases.
- The specification does not state whether zero-movement steps must be included. This implementation records a step for each eligible pond encountered while brine remains, including a step with `movedLiters: 0` when free volume is zero.
- The specification leaves malformed pond handling details open. This implementation rejects a non-array pond collection, malformed pond entries, missing/invalid required fields, negative numeric inputs, and `evapFraction` values outside `[0, 1)` with `TypeError`.
- This is a library module (no CLI/start script). There is no `npm start` command; use the import example above and run tests with `npm test`.
