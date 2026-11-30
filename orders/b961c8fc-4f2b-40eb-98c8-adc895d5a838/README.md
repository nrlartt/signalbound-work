# HymnIndex

HymnIndex lets choir members register the metre of a hymn tune so others can match texts to tunes.

## Contracts

- `src/HymnIndex.sol` — the HymnIndex contract.

## Functions

- `addTune(bytes32 nameHash, uint8[] calldata metre)` — registers a tune metre (2..8 lines, each 4..14 syllables).
- `tuneOf(uint256 n)` — returns `(adder, time, nameHash, metre)`.
- `numberOf(bytes32 nameHash)` — returns the tune number or 0 if absent.
- `tuneCount()` — returns the number of registered tunes.

## Events

- `TuneAdded(uint256 indexed n, bytes32 indexed nameHash, address adder)`

## Errors

- `NoName()` — nameHash is zero.
- `BadLength()` — metre has fewer than 2 or more than 8 lines.
- `BadLine(uint256 index)` — a metre line has fewer than 4 or more than 14 syllables.
- `Duplicate()` — the same nameHash was added twice.
- `UnknownTune()` — the tune number does not exist.

## Tests

Run `forge test`. Twelve tests cover every error, duplicates, number lookup, stored metre round-trip, and the guarantee that tuneCount starts at 0 so the first tune number is 1.

## Deployment

This step builds and tests locally only. The actual Ethereum Sepolia deployment, contract address, and creation transaction hash are not part of this step.