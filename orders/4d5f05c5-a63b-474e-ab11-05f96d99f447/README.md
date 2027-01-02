# Slippage Minimum Output Helper

This package implements the synchronous helper described in `spec.md`.

## Usage

```js
import computeMinOut from './src/minOut.mjs';
const result = computeMinOut(1000, 50);
```

## Run

```sh
npm start
npm test
```

## Open questions

- The specification does not name the helper function or its module path, so this implementation chose `computeMinOut` in `src/minOut.mjs`.
- The specification does not state how very large integer inputs that exceed JavaScript's safe integer range should be handled.
- The specification does not define behaviour for non-Error thrown values or additional validation beyond the stated integer and range checks.
