# Reference

## deposit(bytes32 typeHash, uint8 kind, uint16 teeth)

- **Arguments**:
  - `typeHash` – a `bytes32` value identifying the escapement type.
  - `kind` – a `uint8` selecting the escapement variant.
  - `teeth` – a `uint16` specifying the number of teeth.
- **Returns**: `uint256` – the newly assigned deposit ID.
- **Revert cases**:
  - `NoType` – if `typeHash` is the zero hash (all zeros).
  - `BadKind` – if `kind` is not 1, 2, 3, or 4.
  - `BadTeeth` – if `teeth` is outside the inclusive range 5–200.
  - `AlreadyFiled` – if `typeHash` is already stored.
- **Behaviour**: On success the contract assigns the next available ID (starting at 1), stores the deposit tuple, emits `Deposited`, and returns the ID.

## cite(uint256 n)

- **Arguments**:
  - `n` – a `uint256` deposit ID.
- **Returns**: `uint256` – the citation count after incrementing.
- **Emits**: `Cited(uint256 indexed n, address citer)`.
- **Revert cases**:
  - `UnknownDeposit` – if no deposit exists with ID `n`.
- **Behaviour**: The citation count for deposit `n` is incremented by one, and the `Cited` event is emitted with the caller as `citer`.

## record(uint256 n)

- **Arguments**:
  - `n` – a `uint256` deposit ID.
- **Returns**: `tuple(address depositor, uint256 time, bytes32 typeHash, uint8 kind, uint16 teeth, uint256 citations)`
- **Behaviour**: Returns the stored fields for deposit `n`. Revert behaviour is implied by the `UnknownDeposit` error when `n` is not a valid deposit ID.

## count()

- **Returns**: `uint256` – the total number of deposits currently stored.
- **Behaviour**: Returns the count of all deposits ever successfully filed (IDs start at 1 and are contiguous as long as no deposit is removed, which the brief does not support).

## Open Questions

- The brief does not specify whether `count()` should reflect only active deposits or include those that have been cited; the natural reading of the API suggests a total count of stored deposit tuples.