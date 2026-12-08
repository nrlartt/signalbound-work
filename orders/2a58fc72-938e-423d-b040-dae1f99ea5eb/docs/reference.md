# RideDraw reference

This page documents every function with its inputs, outputs and reverts.

## openRound

Inputs: commitEnd as uint40, revealEnd as uint40.

Outputs: a round id from 1.

Reverts:
- NotHost if the caller is not the host.
- BadTimes if now is not less than commitEnd or commitEnd is not less than revealEnd.
- RoundActive if a round is unfinished.

## commit

Inputs: hash as bytes32.

Outputs: none.

Reverts:
- CommitClosed if called at or after commitEnd.
- AlreadyCommitted if the sender already committed in this round.

The hash must equal keccak256(abi.encode(sender, seed, salt)) for a uint256 seed and bytes32 salt.

## reveal

Inputs: seed as uint256, salt as bytes32.

Outputs: none.

Reverts:
- NotRevealPhase if called before commitEnd or at or after revealEnd.
- BadReveal if the commitment does not match.
- NoCommit if the sender has no commitment in this round.

Reveal works from commitEnd until just before revealEnd and XORs the seed into the round mix.

## finish

Inputs: none.

Outputs: none.

Reverts:
- TooEarly if called before revealEnd.
- NoReveals if nobody revealed.

finish chooses revealed[mix % revealedCount] as the winner.

## roundInfo

Inputs: id as uint256.

Outputs: commitEnd, revealEnd, committed, revealed, winner, finished.

## hasCommitted

Inputs: id as uint256, who as address.

Outputs: committed as bool.

## hasRevealed

Inputs: id as uint256, who as address.

Outputs: revealed as bool.