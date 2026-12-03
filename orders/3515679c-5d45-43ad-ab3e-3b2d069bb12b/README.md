# BedVote

BedVote is a ballot box for on-chain voting. A ballot is opened with a set of options and an end block time. Voters pick one option per ballot, and after the end time the ballot can be tallied to see which option won.

## Overview

- **open(options, endsAt)** – creates a new ballot. options must be 2–8; endsAt must be after the current block time.
- **vote(id, option)** – records one vote per address per ballot.
- **tally(id, option)** – returns the vote count for a given option.
- **hasVoted(id, who)** – checks whether an address has already voted.
- **winner(id)** – returns the winning option and its vote count. A tie goes to the lowest option number.

## Getting Started

The contract has no owner, no constructor arguments, and nothing is payable. Deploy or attach to an address and call the view functions directly.

## Open Questions

- How should front‑ends handle the `StillOpen` and `NoVotes` reverts from `winner`? This is left for the integrator to decide.
- No specific licence or compiler version was provided; both are marked as not specified.