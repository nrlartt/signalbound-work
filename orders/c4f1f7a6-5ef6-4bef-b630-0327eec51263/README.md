# Lay Schedule

A small UTC date scheduler for four named lays: hawser, shroud, cable and yarn.

## Install

No dependencies are required.

## Usage

Import the module:

```js
import { readyOn, turnsDue, nextTurn, layLabel } from './src/lay.mjs';

readyOn('hawser', '2027-04-10'); // '2027-04-24'
turnsDue('hawser', '2027-04-10', '2027-04-24'); // 7
nextTurn('hawser', '2027-04-12'); // '2027-04-14'
layLabel(4); // 'green'
```

Run the command-line entry point:

```
npm start
```

Run the tests:

```
npm test
```

## What the implementation cannot do

The specification does not state:

- What `readyOn`, `turnsDue` or `nextTurn` should do when a lay name is missing or not a string.
- What `turnsDue` should do when the today date equals the start date beyond returning zero complete intervals.
- What `layLabel` should do when given a numeric string such as `'5'` or a boolean.
- Whether dates outside the Gregorian calendar range are supported.
- What the CLI should output for invalid arguments.
- How errors should be caught or handled by callers.
- Whether `turnsDue` should round, truncate, or otherwise treat fractional day differences caused by non-UTC input (all input is specified as UTC).

These behaviours are left open because the specification never defines them.