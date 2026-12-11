# OrganRoll

OrganRoll stores tunes for a carousel organ as note sequences.

## What OrganRoll does

The contract holds tunes identified by ids starting at 1. Each tune has a title, a sequence of notes, a version number and a retired flag. Only the organist, who is the deployer, may add, revise or retire tunes.

## Deployment

The constructor takes no arguments. The deployer is the organist. The contract holds no ETH and nothing is payable.

## Files

- docs/reference.md: every function with its inputs, outputs and reverts.
- docs/errors.md: each error, its cause and the correct client response.
- docs/events.md: how to subscribe to events, including filtering TuneRevised by tune id.
- docs/organist-guide.md: guidance for the organist on note encoding, transposition checks, BadNote indexes and retiring tunes.

## Open questions

Licence, compiler settings and deployed addresses are not specified.