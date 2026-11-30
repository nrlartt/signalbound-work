# HymnIndex Errors

## NoName

Reverted by addTune when nameHash is zero.

## BadLength

Reverted by addTune unless the metre array has 2 to 8 lines.

## BadLine(uint256 index)

Reverted by addTune when metre[index] is outside 4 to 14 syllables. The index identifies which line failed.

## Duplicate

Reverted by addTune when nameHash already exists in the registry.

## Open questions

- Are these custom Solidity errors or require/revert strings? The brief does not say.
- Do the errors carry any additional data beyond the index in BadLine? The brief does not say.