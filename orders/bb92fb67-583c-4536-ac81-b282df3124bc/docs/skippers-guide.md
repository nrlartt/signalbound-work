# Skipper's guide

This guide is for a skipper using PassageBook to reserve a boat.

## What durationMin means

`durationMin` is the passage duration in minutes. It must be between 15 and 90 inclusive. Values below 15 or above 90 cause `book` to revert with `BadDuration`.

## How to choose startUnix

`startUnix` is the passage start expressed as UTC Unix time — the number of seconds elapsed since 1 January 1970, 00:00:00 UTC, not counting leap seconds. It must be strictly later than the current time when `book` is called, otherwise `book` reverts with `StartNotFuture`.

In JavaScript you can derive it from a `Date`:

```js
const startUnix = Math.floor(new Date("2024-06-01T10:00:00Z").getTime() / 1000);
```

## How to hash a boat name with keccak256

PassageBook takes a boat as `bytes32`, not as plain text. A skipper hashes the boat name with keccak256 to obtain that identifier. Using ethers v6:

```js
import { keccak256, toUtf8Bytes } from "ethers";

const boatId = keccak256(toUtf8Bytes("My Boat Name"));
```

The brief does not provide a sample boat name or a corresponding hash, so no example hash value is shown here.

## Open questions

- The brief does not state whether two skippers may book the same boat for overlapping periods.
- The brief does not state a maximum booking horizon or how far ahead `startUnix` may be set.