# NameBoard

## Overview

NameBoard is a first-come registry of bytes32 names. A caller can claim a free name and become its owner. Ownership can be transferred to another address or renounced to free the name for anyone else to claim.

## Functions

- claim(bytes32 name): makes the caller the owner of a free name.
- transferName(bytes32 name, address to): moves ownership from the caller to another address.
- renounce(bytes32 name): frees a name owned by the caller.
- ownerOf(bytes32 name): returns the current owner, or zero when the name is free.
- claimCount(address): returns the number of names an address currently holds.

## Events

- Claimed(bytes32 indexed name, address indexed owner)
- Transferred(bytes32 indexed name, address indexed from, address indexed to)
- Renounced(bytes32 indexed name, address indexed owner)

## Limits and unspecified items

- Licence: not specified.
- Compiler settings: not specified.
- Addresses: not specified.
- There is no admin, no constructor argument and no payable function.

## Documentation

- docs/reference.md: function arguments, results and reverts.
- docs/events.md: how a client subscribes to events.
- docs/owner-guide.md: guidance for name holders.

## Open questions

- The brief does not state how to turn a text label into a bytes32 name; see docs/owner-guide.md.
- The brief does not state a licence.
- The brief does not state compiler settings.
- The brief does not state contract addresses.