# NameBoard

A first-come name registry on Ethereum Sepolia with no ETH handling.

## Contracts

- `NameBoard` — claims, transfers and renounces `bytes32` names.

## Functions

- `claim(bytes32 name)` — claim an unclaimed name.
- `transferName(bytes32 name, address to)` — transfer a name you own.
- `renounce(bytes32 name)` — free a name you own.
- `ownerOf(bytes32 name)` — returns the current owner.
- `claimCount(address owner)` — returns the number of names held.

## Events

- `Claimed(bytes32 indexed name, address indexed owner)`
- `Transferred(bytes32 indexed name, address indexed from, address indexed to)`
- `Renounced(bytes32 indexed name, address indexed owner)`

## Errors

- `ZeroName`, `Taken`, `NotOwner`, `ZeroAddress`

## Tests

Run with `forge test`.

## Deployment

Broadcast to Ethereum Sepolia with Foundry. The release names the Sepolia address and creation transaction hash.