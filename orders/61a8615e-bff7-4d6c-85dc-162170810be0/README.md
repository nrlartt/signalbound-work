# tally-visitors

Library exposing `tallyVisitors`.

## Usage

```js
import { tallyVisitors } from './src/index.mjs';
const result = tallyVisitors([{ gate: 'A', visitors: 3 }]);
```

## Run tests

`npm test`

## Limitations

- Exact error type and message for invalid entries are unspecified.
- Non-array inputs are not specified as supported; behaviour may vary.
- Only non-negative integer visitor counts and non-empty string gate names are supported.
