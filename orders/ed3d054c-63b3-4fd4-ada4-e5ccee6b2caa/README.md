# CarvingAdoption

Source-only Foundry project (Solidity 0.8.24) implementing a sponsorship register for a fictional stepwell conservation trust.

## Contract

- `src/CarvingAdoption.sol`: trust-managed carving registry.
  - Constructor takes the trust address.
  - Trust lists numbered stone carvings with level `1..7` and a short `bytes32` label.
  - Any address may adopt an unadopted carving for a fixed term of 365 days.
  - No address may hold more than 3 active (non-lapsed) adoptions; expired adoptions are cleaned/recomputed before enforcing the limit.
  - An adopter may renew only during the final 30 days of the term, extending it by 365 days.
  - Once a term lapses, anyone else may adopt the carving.
  - `currentAdopter(id)` returns the current adopter or `address(0)` when unadopted/lapsed.
  - Emits `CarvingListed`, `Adopted`, and `Renewed` events.
  - Holds no ETH and issues no token.

## Tests

- `test/CarvingAdoption.t.sol`: Foundry tests covering listing permissions/validation, adoption, max-active limit, lapse behavior, renewal window rules, and event emission.

## Build and test

```bash
forge build
forge test
```
