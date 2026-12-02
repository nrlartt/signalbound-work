# StuffChest vat guide

This guide is for vat workers handling fibre lots. It covers the four fibre kinds, the weightDag unit, and how to take keccak256 of a lot label.

## The four fibre kinds

StuffChest accepts exactly four fibre kinds, identified by number:

- 1 rag
- 2 bast
- 3 hemp
- 4 cotton

Any other fibre number causes `deposit` to revert with `BadFibre`.

## Weight in weightDag

Weights are recorded in decagrams (weightDag). One kilogram equals 100 decagrams.

For example, 2.5 kg is written as 250 weightDag because 2.5 × 100 = 250.

The accepted range is 10 to 8000 weightDag inclusive. Values outside that range cause `deposit` to revert with `BadWeight`.

## Taking keccak256 of a lot label

To store a lot, first compute the keccak256 hash of its lot label. The method is:

1. Take the lot label as a UTF-8 string.
2. Encode the string to bytes.
3. Apply the keccak256 hash function to those bytes.
4. Use the resulting 32-byte value as the `lotHash` argument to `deposit`.

A zero hash is not allowed; `deposit` reverts with `NoLot` when `lotHash` is zero.

### ethers v6 example

```ts
import { ethers } from "ethers";

const lotHash = ethers.keccak256(ethers.toUtf8Bytes("lot label"));
```

This shows the method only. No fabricated hash is shown.

## Open questions

- The maximum length of a lot label is not specified.
- Whether lot labels must be unique before hashing is not specified.
- The character encoding beyond UTF-8 is not specified.
- Whether whitespace in lot labels is trimmed before hashing is not specified.
- The licence is not specified.
- The compiler setting is not specified.
- The contract address is not specified.