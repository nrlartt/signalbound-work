# Reference

This page lists every external function the LatchBox contract exposes, along with its arguments, return values, and revert conditions.

## `seal(bytes32 digest, uint40 openAt)`

- **Arguments**:
  - `digest`: `bytes32` – the content hash the note will be locked behind.
  - `openAt`: `uint40` – the block timestamp after which the note may be opened.
- **Returns**: `uint256` – the note ID, starting from 1 and incrementing with each seal.
- **Reverts**:
  - `EmptyDigest` if `digest` is the zero bytes32.
  - `TooEarlyToSeal` if `openAt` is not strictly after the current block time.

## `open(uint256 id, bytes calldata preimage)`

- **Arguments**:
  - `id`: `uint256` – the note ID returned by a prior `seal` call.
  - `preimage`: `bytes` – arbitrary calldata; its keccak256 is compared against the note's digest.
- **Returns**: `void` (the transaction records the opener and emits `Opened`).
- **Reverts**:
  - `UnknownNote` if no note exists with the given `id`.
  - `NotYet` if the current block time is before `note(id).openAt`.
  - `AlreadyOpen` if the note has already been opened.
  - `WrongPreimage` if `keccak256(preimage) != note(id).digest`.

## `note(uint256 id)`

- **Arguments**: `id`: `uint256` – the note identifier.
- **Returns**:
  - `sealer`: `address` – the address that performed the seal.
  - `digest`: `bytes32` – the stored digest.
  - `openAt`: `uint40` – the timestamp after which the note may open.
  - `opened`: `bool` – whether the note has been opened.
  - `opener`: `address` – the address that opened the note, or zero if never opened.

## `noteCount()`

- **Returns**: `uint256` – the total number of notes ever sealed.

## Events

- `Sealed(uint256 indexed id, address indexed sealer, bytes32 digest, uint40 openAt)`
- `Opened(uint256 indexed id, address indexed opener, uint256 size)`

*All examples on this page use ethers v6.*