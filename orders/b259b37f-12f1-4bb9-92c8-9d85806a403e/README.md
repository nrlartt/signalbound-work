# Loft helper

A small module for loft drying and flip scheduling.

## Install

No dependencies are required. Install with:

```
npm install
```

## Run

Run the entry point with:

```
npm start
```

## Test

Run the offline test suite with:

```
npm test
```

## Usage

```js
import {
  readyOn,
  flipsDue,
  earliestFlip,
  loftLabel
} from "loft-helper";

readyOn("rag", "2027-05-01"); // "2027-05-15"
flipsDue("rag", "2027-05-01", "2027-05-15"); // 7
earliestFlip("rag", "2027-05-03"); // "2027-05-05"
loftLabel(21); // "ready"
```

## Open questions

The specification does not state:

- What `npm start` should print or do beyond running `src/index.mjs`.
- Whether `loftLabel` accepts numeric strings such as `"5"`.
- Whether `flipsDue` accepts dates with times or offsets.
- What happens when `readyOn`, `flipsDue` or `earliestFlip` receive a non-string date input.
- Whether ages larger than twenty-one days remain labelled `ready` indefinitely.
- What the module should export beyond the four named functions.

This implementation was written from the specification alone and makes no claim of parity with any other code.