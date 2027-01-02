# Fee Tier

Implements `computeFeeTier(amount)` as an ES module.

## Usage

```js
import { computeFeeTier } from './src/computeFeeTier.mjs';
console.log(computeFeeTier(10000));
```

## Run

```sh
npm start
```

## Test

```sh
npm test
```

## Open questions

- The specification does not state whether non-Number integer types such as BigInt are accepted.
- The specification does not state rounding or precision behavior for amounts beyond safe integer range.
