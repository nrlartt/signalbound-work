# Honey grading helper

A Node.js ES module project implementing the honey grading helper specification.

## Usage

Import the module:

```js
import { parseMoisture, grade, frameYield } from "./src/honey.mjs";

parseMoisture("17.5"); // 175
grade(175); // "A"
frameYield(10); // 19800
```

Run the CLI:

```sh
npm start
node src/cli.mjs 17.5 10
```

## Tests

Run the offline test suite with Node's native test runner:

```sh
npm test
node --test
```

## Open questions from the specification

The specification does not state:
- What grade should be returned for non-integer moisture values passed to grade beyond the requirement that they throw.
- What frameYield should return when frames is omitted entirely.
- Whether parseMoisture accepts leading zeros such as "01.5".
- Whether grade accepts numeric strings such as "175".
- What error type (beyond message) should be thrown for invalid input.

This implementation was written from the specification alone and makes no claim of parity with any original system.