# StrandBank Reference

This page lists every external function of the StrandBank contract, along with its arguments, return values, and revert conditions. All function names are as they appear in the contract source.

## `file(bytes32 coilHash, uint8 lay, uint16 fathoms)`

Allocates a new coil identifier. The identifier assigned is the next sequential number, beginning at 1.

### Arguments

- `coilHash` of type `bytes32` – the unique identifier for the coil.
- `lay` of type `uint8` – the lay classification.
- `fathoms` of type `uint16` – the depth in fathoms.

### Results

- The transaction does not return a value; it emits `Filed` on success.

### Revert Cases

- `EmptyHash` – reverts if `coilHash` is the zero hash.
- `BadLay` – reverts if `lay` is not 1 (hawser), 2 (shroud), 3 (cable), or 4 (yarn).
- `BadLength` – reverts if `fathoms` is outside the range 3..180 inclusive.
- `AlreadyFiled` – reverts if this `coilHash` was already accepted.

## `note(uint256 n)`

Increments the note counter for a previously filed coil and emits `Noted`.

### Arguments

- `n` of type `uint256` – the coil identifier returned by a prior `file` call.

### Results

- The transaction does not return a value; it emits `Noted` on success.

### Revert Cases

- `UnknownCoil` – reverts if no coil has been filed with identifier `n`.

## `entry(uint256 n)`

Queries the details of a filed coil.

### Arguments

- `n` of type `uint256` – the coil identifier.

### Return Values

- `filer` of type `address` – the address that filed the coil.
- `time` of type `uint256` – the block timestamp at filing.
- `coilHash` of type `bytes32` – the hash supplied to `file`.
- `lay` of type `uint8` – the lay classification.
- `fathoms` of type `uint16` – the fathom depth.
- `notes` of type `uint256` – the current note count for this coil.

## `total()`

Returns the number of coils that have been filed.

### Return Value

- `uint256` – the total count of filed coils.

*No licence, compiler flag, or contract address is specified in the brief. All such placeholders are written as `not specified` throughout these documents.*