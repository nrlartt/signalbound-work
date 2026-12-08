# RideDraw

RideDraw is a commit-reveal draw that picks one winner of a free summit ride per round. The deployer is host. The contract holds no ETH and nothing is payable.

## How a round works

1. The host calls openRound to start a round with a commit end time and a reveal end time.
2. Participants call commit with a commitment hash before commitEnd.
3. Participants call reveal with their seed and salt from commitEnd until just before revealEnd.
4. The host calls finish after revealEnd to choose the winner.

## Files

- docs/reference.md: every function with inputs, outputs and reverts.
- docs/errors.md: one section per error with its cause and what a client should do.
- docs/events.md: how a client listens, including filtering Committed by round id.
- docs/player-guide.md: for a rider entering the draw.

## Open questions

Licence, compiler settings and addresses are not specified.