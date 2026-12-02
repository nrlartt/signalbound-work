# Sealer Guide

This page walks through the process of sealing a note in LatchBox. It covers choosing an open-at timestamp, computing the digest, and what happens if the preimage is lost.

## Choosing `openAt`

- The `openAt` parameter is a `uint40` representing a block timestamp.
- It must be **strictly after** the current block time at the moment `seal` is mined.
- If you provide a timestamp in the past, the transaction will revert with `TooEarlyToSeal`.
- There is no upper bound on `openAt` beyond the `uint40` range, but choosing a far-future value keeps the note sealed longer.

## Computing the Digest

- The caller provides a `bytes32` digest directly; LatchBox does not derive it.
- To create a digest from arbitrary data, use `keccak256` over the **exact bytes** you intend to seal.
- **Method (keccak256)**:
  ```solidity
  bytes32 digest = keccak256('Hello, LatchBox!');
  seal(digest, block.timestamp + 3600);
  ```
- The brief specifies: compute the digest with `keccak256` over the exact bytes. Do not use any other hashing routine.
- The resulting `bytes32` is passed as the first argument to `seal`.

## What Happens If the Preimage Is Lost

- When a note is opened, the caller must supply `bytes calldata preimage` such that `keccak256(preimage) == note.digest`.
- If the preimage is lost, anyone who knows the original data can recompute the hash, but anyone who only has the digest cannot recover the original data—keccak256 is one-way.
- The `WrongPreimage` revert occurs exactly when `keccak256(preimage) != note.digest`. Supplying any bytes that do not hash to the stored digest will cause the transaction to fail.
- **Practical advice**: keep the preimage off-chain in a reliable store (IPFS, database, etc.) if you need to reconstruct openings later.

*All examples use ethers v6 for contract interaction.*