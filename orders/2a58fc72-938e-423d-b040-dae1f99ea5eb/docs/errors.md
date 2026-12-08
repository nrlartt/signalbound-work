# RideDraw errors

One section per error with its cause and what a client should do.

## NotHost

Cause: the caller is not the host.

What a client should do: only the host may open a round; a non-host client should not call openRound.

## BadTimes

Cause: now is not less than commitEnd, or commitEnd is not less than revealEnd.

What a client should do: supply times where commitEnd is in the future and revealEnd is later than commitEnd.

## RoundActive

Cause: a round is unfinished.

What a client should do: wait for the current round to finish before opening another.

## CommitClosed

Cause: commit was called at or after commitEnd.

What a client should do: commit before commitEnd.

## AlreadyCommitted

Cause: the sender already committed in this round.

What a client should do: use the existing commitment; do not commit again.

## NotRevealPhase

Cause: reveal was called before commitEnd or at or after revealEnd.

What a client should do: reveal from commitEnd until just before revealEnd.

## BadReveal

Cause: the commitment does not match the revealed seed and salt.

What a client should do: reveal with the same seed and salt used to build the commitment.

## NoCommit

Cause: the sender has no commitment in this round.

What a client should do: commit before attempting to reveal.

## TooEarly

Cause: finish was called before revealEnd.

What a client should do: wait until revealEnd has passed.

## NoReveals

Cause: nobody revealed in the round.

What a client should do: ensure at least one participant reveals before calling finish.