# Errors

Every revert condition and the recommended client reaction.

## BadOptions
- **Trigger** – `open` is called with `options` outside the range 2–8.
- **Client reaction** – reject the transaction and display an error such as "Invalid number of options. Choose between 2 and 8."

## BadEnd
- **Trigger** – `open` is called with `endsAt` less than or equal to the current block time.
- **Client reaction** – reject the transaction and show an error like "End time must be in the future."

## UnknownBallot
- **Trigger** – `vote` or `tally` is called with a ballot `id` that does not exist.
- **Client reaction** – treat the call as invalid; do not attempt to proceed with that ballot identifier.

## Closed
- **Trigger** – `vote` is called after the ballot’s `endsAt` block time has been reached.
- **Client reaction** – reject the vote and inform the user that voting is closed for this ballot.

## BadOption
- **Trigger** – `vote` is called with `option >= options` for the given ballot.
- **Client reaction** – reject the vote and remind the voter to pick a valid option number.

## AlreadyVoted
- **Trigger** – a voter calls `vote` more than once for the same ballot.
- **Client reaction** – display that the address has already voted in this ballot and ignore the duplicate attempt.

## StillOpen
- **Trigger** – `winner` is called before `endsAt` has passed.
- **Client reaction** – wait until the ballot is closed or inform the user that the result is not yet available.

## NoVotes
- **Trigger** – `winner` is called after the ballot closed but every option has zero votes.
- **Client reaction** – report that the ballot had no participation; no winner can be declared.
