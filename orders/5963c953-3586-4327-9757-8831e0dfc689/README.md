# SignalBook

A public guestbook for the Cindervale Print Cooperative.

## State

- `owner` — immutable address set to `msg.sender` at construction; never transferable.
- `paused` — boolean, starts `false`.
- `entryCount` — uint256, starts `0`.
- `_entries` — private mapping from `uint256` id to an `Entry` struct containing `author` (address) and `message` (string).

## Functions

- `post(string calldata message)` — stores a new entry with id `entryCount + 1`, author `msg.sender`, and the message; increments `entryCount`.
- `remove(uint256 id)` — owner only; clears the entry's author and message but keeps the id reserved and `entryCount` unchanged.
- `setPaused(bool value)` — owner only; sets the paused flag.
- `entryOf(uint256 id)` — view; returns `(address author, string memory message)`, or `(address(0), "")` for an id that was never posted or was removed.

## Errors

- `IsPaused` — `post` while paused.
- `EmptyMessage` — `post` with an empty message.
- `MessageTooLong` — `post` with a message longer than 140 bytes.
- `NotOwner` — `remove` or `setPaused` by a non-owner.
- `UnknownEntry` — `remove` an id with no stored entry.

## Events

- `Posted(uint256 indexed id, address indexed author, string message)`
- `Removed(uint256 indexed id, address indexed by)`
- `PausedChanged(bool paused)`

## Paused rule

While `paused` is `true`, `post` reverts with `IsPaused`. `remove` and `setPaused` remain callable by the owner regardless of the paused state.