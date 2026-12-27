# Cistern Router

This package implements the `routeCisterns` behaviour described in `spec.md`.

## Usage

```js
import { routeCisterns } from './src/cistern-router.mjs';

const result = routeCisterns(100, [
  { id: 'roof', priority: 2, capacityLiters: 40, currentLevelLiters: 10, lossRate: 0.1 }
]);
```

## Tests

Run:

```sh
npm test
```

## Open questions

- The exact meaning of `overflow` is not specified.
- Whether equal-priority terraces must preserve input order is an implementation choice pending confirmation.
- Behaviour for non-array terrace collections, non-object terrace descriptors, missing fields, and non-finite numeric values is not specified.
- Error type and message text are not specified.
