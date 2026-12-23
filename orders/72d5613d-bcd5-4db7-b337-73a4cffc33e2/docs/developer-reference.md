# Developer Reference

## ABI signatures

- catalogueRope(string label, string fibre, uint256 lengthM)
- certifyProofTest(uint256 id)
- ropeOf(uint256 id)
- ropeTotal()

## Events

- RopeCatalogued
- RopeProofTested

## Revert reasons

- A rope length outside 1-1200 metres reverts.
- Calling certifyProofTest on a rope you did not catalogue reverts.

## Sepolia integration notes

This contract is intended for Sepolia integration.

## Open questions

- The live contract address on Sepolia is not stated in the brief.
- The deployment block on Sepolia is not stated in the brief.
- The brief does not state the exact event parameter definitions for RopeCatalogued and RopeProofTested.
- The brief does not state the exact revert reason strings.
- The brief does not state the RPC endpoint or chain ID for Sepolia integration.