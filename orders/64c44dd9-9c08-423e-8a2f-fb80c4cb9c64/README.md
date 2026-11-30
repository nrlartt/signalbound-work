# HymnIndex

## Overview

HymnIndex is a Solidity contract that registers hymn tunes. Each tune is identified by a tune number starting at 1 and is associated with a name hash, a metre, the address of the address that added it, and the time it was added. The contract exposes exactly four functions: addTune, tuneOf, numberOf, and tuneCount. It emits a TuneAdded event whenever a tune is registered.

## Interface

The contract interface is fixed and must not be extended:

- addTune(bytes32 nameHash, uint8[] metre) returns a tune number starting at 1
- tuneOf(uint256 n) returns (address adder, uint256 time, bytes32 nameHash, uint8[] metre) or UnknownTune
- numberOf(bytes32 nameHash) returns the tune number or 0
- tuneCount() returns the total number of tunes

## Errors

- NoName: revert when nameHash is zero
- BadLength: revert unless the metre has 2 to 8 lines
- BadLine(uint256 index): revert when a metre line is outside 4 to 14 syllables
- Duplicate: revert when nameHash already exists

## Events

- TuneAdded(uint256 indexed n, bytes32 indexed nameHash, address adder)

## Ownership and payments

The contract has no owner, no constructor arguments, and nothing is payable.

## Licence, compiler version, deployed address

Not specified.

## Open questions

- What SPDX licence identifier applies to the contract source?
- Which Solidity compiler version should be used?
- Is there a deployed contract address, and on which network?

## Related pages

- docs/api.md — function inputs, outputs, and failure cases
- docs/errors.md — error reference
- docs/events.md — event reference
- docs/for-musicians.md — metre entry and name hashing for musicians