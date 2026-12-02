# StuffChest

StuffChest is a smart-contract interface for storing lots of fibre by weight and citing stored deposits. This documentation covers solely the interface described in the paid brief; no further methods exist.

## Interface

- `deposit(bytes32 lotHash, uint8 fibre, uint16 weightDag)` returns a deposit number starting at 1
- `cite(uint256 n)` raises the citation counter, emits Cited, and reverts on unknown deposits
- `record(uint256 n)` returns depositor, time, lotHash, fibre, weightDag, citations
- `count()` returns how many deposits exist

## Events

- `Deposited(uint256 indexed n, bytes32 indexed lotHash, address depositor)`
- `Cited(uint256 indexed n, address citer)`

## Constraints

- No owner
- No constructor arguments
- Nothing payable

## Required pages

- `docs/reference.md` — each function with inputs, outputs and failures
- `docs/errors.md` — revert conditions
- `docs/events.md` — how a front-end would subscribe
- `docs/vat-guide.md` — fibre kinds, weightDag conversion, and keccak256 method for lot labels

## Open questions

- The licence is not specified.
- The compiler setting is not specified.
- The contract address is not specified.
- Any deployment network or address is not specified.
- Whether `cite` can be called multiple times on the same deposit is not specified.
- Whether `record` reverts for an out-of-range deposit number is not specified.
- The exact citation counter starting value is not specified.
- The time unit returned by `record` is not specified.
- Any access control beyond the stated no-owner rule is not specified.
- Whether deposits can be withdrawn or removed is not specified.
- The maximum number of deposits is not specified.
- Any fee or gas-related behaviour is not specified.