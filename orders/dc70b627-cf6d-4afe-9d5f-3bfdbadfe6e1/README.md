# LatchBox Documentation

LatchBox is a contract for storing sealed notes. A note is sealed with a digest and an open-at timestamp; anyone can open a note by providing a preimage that hashes to the digest.

## Overview

- **Seal**: `seal(bytes32 digest, uint40 openAt)` returns a note ID starting at 1. Reverts if the digest is zero (`EmptyDigest`) or if `openAt` is not after the current block time (`TooEarlyToSeal`).
- **Open**: `open(uint256 id, bytes calldata preimage)` reverts if the note is unknown (`UnknownNote`), not yet open (`NotYet`), already open (`AlreadyOpen`), or if the preimage's keccak256 does not match the digest (`WrongPreimage`). On success, the opener is recorded and `Opened` is emitted.
- **Note lookup**: `note(id)` returns `sealer`, `digest`, `openAt`, `opened`, and `opener`. `noteCount()` returns the total number of sealed notes.
- **Seal event**: `Sealed(uint256 indexed id, address indexed sealer, bytes32 digest, uint40 openAt)`.
- **Open event**: `Opened(uint256 indexed id, address indexed opener, uint256 size)`.

## Getting Started

See the individual docs pages for function references, error explanations, event subscription guidance, and a sealer walkthrough.

All examples use [ethers v6](https://docs.ethers.org/v6/).