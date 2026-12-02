# Bench Guide for Makers

This page is intended for makers who want to understand the four escapement kinds, the significance of the teeth count, and how to compute the type‑hash used in `deposit`.

## Escapement Kinds

The brief defines four kinds, each identified by a `uint8` value:

| Kind Value | Name      | Brief Description
|------------|-----------|-------------------|
| 1          | anchor    | The kind value for an anchor escapement.
| 2          | deadbeat  | The kind value for a deadbeat escapement.
| 3          | cylinder  | The kind value for a cylinder escapement.
| 4          | detent    | The kind value for a detent escapement.

## Teeth Count

The `teeth` argument is a `uint16` must be in the inclusive range **5–200**. Values outside this range cause the `BadTeeth` revert. The teeth count represents the number of engagement points on the escapement wheel; higher values generally produce finer timekeeping adjustments.

## Type‑Hash Computation

The `typeHash` passed to `deposit` is intended to be the keccak256 hash of a label string that identifies the escapement type. The brief specifies that the hashing method is keccak256, but does not prescribe a canonical label format. Makers should compute the hash as follows:

```text
typeHash = keccak256(label)
```

Where `label` is an arbitrary string chosen by the maker. The resulting 32‑byte value is then used as the `typeHash` argument. Note that passing the zero hash will cause the `NoType` revert.

**Example**: To hash the label "anchor‑standard":

```text
typeHash = keccak256("anchor‑standard")
```

The exact hexadecimal digest will depend on the string bytes; the brief does not provide a fixed digest.

## Example Code (ethers v6)

```javascript
import { ethers } from "ethers";

// Compute a type hash from a label
const label = "anchor-standard";
const typeHash = ethers.keccak256(ethers.toUtf8Bytes(label));

// Interact with the contract
const provider = new ethers.JsonRpcProvider("https://rpc.example.com");
const abi = [
  "function deposit(bytes32 typeHash, uint8 kind, uint16 teeth) returns (uint256)",
  "function cite(uint256 n) returns (uint256)"
];
const contract = new ethers.Contract("0xYourContractAddress", abi, provider);

// Deposit an anchor escapement with 42 teeth
const id = await contract.deposit(typeHash, 1, 42);
console.log("Deposit ID:", id.toString());
```

## Open Questions

- The brief does not specify a standard label format or whether the label should include a version or creator prefix; makers are free to choose any string, but should be aware that different labels produce different type hashes.
- No guidance is given on whether the contract should enforce any particular label encoding; the brief only requires that `typeHash` be a `bytes32` value.