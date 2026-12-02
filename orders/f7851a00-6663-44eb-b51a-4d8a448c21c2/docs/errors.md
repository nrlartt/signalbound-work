# StrandBank Error Conditions

This page documents the four revert conditions that the StrandBank contract can trigger, and the circumstances under which each one fires.

## EmptyHash

Reverts when the `coilHash` argument supplied to `file` is the zero `bytes32` value. This is the first check performed during allocation and ensures that every filed coil has a non‑empty identifier.

## BadLay

Reverts when the `lay` argument is not one of the four permitted values:
- 1 – hawser
- 2 – shroud
- 3 – cable
- 4 – yarn

If `lay` is 0, 5, or any other value, the transaction reverts with this error.

## BadLength

Reverts when the `fathoms` argument is outside the inclusive range 3..180. Values below 3 or above 180 are rejected, keeping the stored fathom count within a bounded domain.

## AlreadyFiled

Reverts when the same `coilHash` has already been accepted by the contract. This prevents duplicate allocations and ensures that each identifier maps to a unique hash.

*No compiler flag, licence, or contract address is specified in the brief. These are written as `not specified` wherever they would normally appear.*