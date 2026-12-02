# LatchBox

Commit-and-reveal note store for Ethereum Sepolia.

## Contracts

- `src/LatchBox.sol` — seal a digest with a future opening time, later open by revealing a preimage whose keccak256 matches the sealed digest.

## Functions

- `seal(bytes32 digest, uint40 openAt) returns (uint256 id)` — commits to a digest, id starts at 1. Reverts `EmptyDigest` for a zero digest and `TooEarlyToSeal` when openAt is not later than block.timestamp. Emits `Sealed`.
- `open(uint256 id, bytes calldata preimage)` — opens a sealed note. Reverts `NotYet` before openAt, `AlreadyOpen` if already opened, `WrongPreimage` if the preimage hash mismatches, and `UnknownNote` for a nonexistent id. Emits `Opened`.
- `note(uint256 id)` — returns sealer, digest, openAt, opened, opener.
- `noteCount()` — public view returning the total number of notes sealed.

## Tests

Run `forge test`. Thirteen tests cover every revert, the happy path, a second sealer, unknown-note reads, and event emission.

## Deployment

This step builds and tests the contracts only. The actual Sepolia deployment, verified address, and creation transaction hash are produced in a later step.