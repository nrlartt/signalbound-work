# Errors

LatchBox defines the following custom errors. Each error reverts the transaction with a descriptive message.

## `EmptyDigest`

- **Condition**: Emitted (and the transaction reverts) when `seal` is called with a zero `bytes32` digest.
- **Brief note**: This is the only validation on the digest field beyond the keccak256 comparison in `WrongPreimage`.

## `TooEarlyToSeal`

- **Condition**: Emitted when `seal` is called with an `openAt` that is not after the current block time.
- **Brief note**: The check is a strict `> `comparison against the current timestamp.

## `UnknownNote`

- **Condition**: Emitted when `open` is called with an `id` that has never been produced by `seal`.
- **Brief note**: The note ID space starts at 1; gaps are not permitted.

## `NotYet`

- **Condition**: Emitted when `open` is called before `note(id).openAt` has passed.
- **Brief note**: The comparison uses the block timestamp; pending blocks do not advance the time used for this check.

## `AlreadyOpen`

- **Condition**: Emitted when `open` is called on a note that already has `opened == true`.
- **Brief note**: A note can only be opened once.

## `WrongPreimage`

- **Condition**: Emitted when `open` is called and `keccak256(preimage) != note(id).digest`.
- **Brief note**: The preimage is any bytes value; the comparison is a full keccak256 hash check.

*All examples use ethers v6 for error decoding.*