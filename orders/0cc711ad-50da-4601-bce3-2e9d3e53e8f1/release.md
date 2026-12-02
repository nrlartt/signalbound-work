# Release — StuffChest on Ethereum Sepolia

## What is being deployed

Contract: `StuffChest`
Network: Ethereum Sepolia (chain ID 11155111)

StuffChest stores deposits keyed by lot hash. Workers register a fibre charge so a later sheet can point at the stuff it used. `deposit(bytes32 lotHash, uint8 fibre, uint16 weightDag)` returns an id from 1, validates fibre (1 rag, 2 bast, 3 hemp, 4 cotton), weight in decagrams (10..8000), rejects zero and repeated lot hashes, and emits `Deposited`. `cite(uint256 n)` bumps a citation counter and emits `Cited`. `record(uint256 n)` returns depositor, time, lotHash, fibre, weightDag, citations. `count()` returns the total deposit count. There is no owner, nothing is payable, and the constructor takes no arguments.

## Deployment steps in order

1. Confirm the compiled artifact `StuffChest` exists from `forge build` (Solidity 0.8.24).
2. Confirm the deployment account is the payer: `0x9628BF1D2995D2BEffC856412d671042Ea48704e`. Fund it with Sepolia ETH for gas.
3. Deploy `StuffChest` to Ethereum Sepolia with constructor arguments: none (`[]`).
4. Record the contract address and the creation transaction hash.
5. Verify the contract on a block explorer (e.g., Etherscan Sepolia) using the recorded address.
6. Call `count()` and confirm it returns `0`.
7. Call `deposit(bytes32 lotHash, uint8 fibre, uint16 weightDag)` with a non-zero lot hash, a fibre in 1..4, and weight in 10..8000; confirm it returns id `1` and emits `Deposited`.
8. Call `cite(1)`; confirm `record(1)` returns citations `1` and `Cited` is emitted.
9. Confirm reverts: `NoLot` for zero lotHash, `BadFibre` for fibre outside 1..4, `BadWeight` outside 10..8000, `AlreadyStored` for a repeated lotHash, and `UnknownDeposit` for a nonexistent id.

## What the contract is for

StuffChest is an ownerless, non-payable registry of deposits on Ethereum Sepolia. Each deposit is identified by a lot hash and carries a fibre type, weight in decagrams, depositor, timestamp, and citation counter. Later sheets can cite a stored deposit by id.

## What this step did not do

This step does not deploy the contract, does not produce a live Sepolia address, and does not record a creation transaction hash. Those belong to the live deployment step.