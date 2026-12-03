# Reference

This page lists every public function of the BedVote contract, its arguments, return values, and the conditions under which it reverts.

## open
```solidity
function open(uint8 options, uint40 endsAt) external returns (uint256 id)
```
- **options** – number of choices, must be between 2 and 8 inclusive.
- **endsAt** – block timestamp after which the ballot is closed.
- **Returns** – the ballot identifier.
- **Reverts** with **BadOptions** if `options` is outside the 2–8 range.
- **Reverts** with **BadEnd** if `endsAt` is not strictly greater than the current block time.

## vote
```solidity
function vote(uint256 id, uint8 option) external
```
- **id** – ballot identifier returned by `open`.
- **option** – the choice the voter selects, must be less than `options`.
- **Reverts** with **UnknownBallot** if no ballot with that `id` exists.
- **Reverts** with **Closed** if the current block time is at or after `endsAt`.
- **Reverts** with **BadOption** if `option >= options`.
- **Reverts** with **AlreadyVoted** if the caller has already voted in this ballot.

## tally
```solidity
function tally(uint256 id, uint8 option) external view returns (uint256)
```
- **id** – ballot identifier.
- **option** – the choice to query.
- **Returns** – the number of votes that `option` received.

## hasVoted
```solidity
function hasVoted(uint256 id, address who) external view returns (bool)
```
- **id** – ballot identifier.
- **who** – address to check.
- **Returns** – `true` if `who` has voted in ballot `id`, otherwise `false`.

## winner
```solidity
function winner(uint256 id) external view returns (uint8, uint256)
```
- **Returns** – `(option, voteCount)`.
- **Reverts** with **StillOpen** if the ballot’s `endsAt` has not yet been reached.
- **Reverts** with **NoVotes** if every option has zero votes.
- **Tie‑breaking** – if two or more options tie for the most votes, the lowest option number is returned.
