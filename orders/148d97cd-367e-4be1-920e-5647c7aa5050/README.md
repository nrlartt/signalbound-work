# ThreadLot

ThreadLot binds linen thread lots to books on Ethereum Sepolia. Binders register lots with colour, metres and ply; each lot receives a number starting at 1 and can later be retired by its registrant.

## Contracts

- `src/ThreadLot.sol` — `register`, `retire`, `lotInfo`, `lotCount`.

## Tests

Run `forge test`. Eight tests cover every error path and the retire flow.

## Deployment

This step ships the Foundry project only. The genuine Sepolia deployment, contract address and creation transaction hash are produced in a later step and are not included here.
