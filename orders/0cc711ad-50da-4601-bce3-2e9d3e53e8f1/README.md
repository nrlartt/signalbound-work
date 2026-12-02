# StuffChest

StuffChest is a Solidity contract deployed on Ethereum Sepolia that stores deposits keyed by lot hash.

## Functions

- `deposit(bytes32 lotHash, uint8 fibre, uint16 weightDag) returns (uint256 n)` — Store a lot. Fibre: 1 rag, 2 bast, 3 hemp, 4 cotton. Weight in decagrams: 10..8000. Returns an id starting from 1.
- `cite(uint256 n)` — Bump the citation counter for deposit `n`.
- `record(uint256 n) returns (address, uint256, bytes32, uint8, uint16, uint256)` — Return depositor, time, lotHash, fibre, weightDag, citations.
- `count() returns (uint256)` — Total number of deposits.

## Errors

- `BadFibre(uint8 fibre)` — Fibre not in 1..4.
- `BadWeight(uint16 weightDag)` — Weight outside 10..8000.
- `NoLot()` — Zero lot hash.
- `AlreadyStored(bytes32 lotHash)` — Repeated lot hash.
- `UnknownDeposit(uint256 n)` — Deposit id does not exist.

## Events

- `Deposited(uint256 indexed n, bytes32 indexed lotHash, address depositor)`
- `Cited(uint256 indexed n, address citer)`

## Tests

Run `forge test`. Eight or more tests cover every revert, citation counting, and the stored record.

## Deployment

This step builds the Foundry project and runs its tests. A live Sepolia creation transaction, the deployment address, the transaction hash, and `deploy.json` are produced in a later step; no address is invented here.