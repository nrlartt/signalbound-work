# Regulation helper

A Node.js ES module implementing dueOn, checksDue, nextCheck, and rateLabel for four fixed calibers.

## Usage

```js
import { dueOn, checksDue, nextCheck, rateLabel } from './src/regulation.mjs';

dueOn('carriage', '2027-06-01'); // '2028-05-31'
checksDue('carriage', '2027-06-01', '2027-07-01'); // 1
nextCheck('marine', '2027-06-10'); // '2027-06-24'
rateLabel(60); // 'slow'
```

## Run

Start:

```
npm start
```

Tests:

```
npm test
```

## What the implementation cannot do

The specification does not define behaviour for:
- date inputs that are not strings
- rate inputs that are not numbers
- caliber names that are not strings
- any caliber beyond carriage, longcase, marine, and lantern
- any service or check interval other than the fixed day counts
- any rate band beyond fast, in-beat, slow, and errant
- any output format other than YYYY-MM-DD strings and integer counts

This implementation was written from the specification alone and makes no claim of parity with any other implementation.
