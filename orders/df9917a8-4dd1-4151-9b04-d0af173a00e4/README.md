# Broadcast EscapementBank

A Foundry project implementing the Broadcast EscapementBank contract.

## Overview

Makers register an escapement so a later movement can cite the type it uses. The contract has no owner, no payable functions, and no constructor arguments.

## Contracts

- `src/EscapementBank.sol` — the escrow registry.

## Functions

- `deposit(bytes32 typeHash, uint8 kind, uint16 teeth) returns (uint256 n)` — register a new escapement.
- `cite(uint256 n)` — cite a deposit, incrementing its citation counter.
- `record(uint256 n) returns (...)` — return the stored record for a deposit.
- `count() returns (uint256)` — return the total deposit count.

## Events

- `Deposited(uint256 indexed n, bytes32 indexed typeHash, address depositor)`
- `Cited(uint256 indexed n, address citer)`

## Errors

- `BadKind(uint8 kind)`
- `BadTeeth(uint16 teeth)`
- `NoType()`
- `AlreadyFiled(bytes32 typeHash)`
- `UnknownDeposit(uint256 n)`

## Tests

Run `forge test` to execute the test suite in `test/EscapementBank.t.sol`.

## Deployment

This project has not been deployed to Ethereum Sepolia. See `release.md` and `deploy.json` for deployment status.

## License

MIT