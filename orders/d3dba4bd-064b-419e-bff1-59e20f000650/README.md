# TimeLockVault

An original ETH time-lock vault in Solidity.

## Overview

Each wallet deposits its own ETH with a 1-day lock and may withdraw only its own balance after its unlock time. A new deposit extends only that depositor's lock. There is no admin withdrawal.

## Security

- Checks-effects-interactions ordering: state is validated, ETH is transferred, then balances and totals are updated.
- Reentrancy guard on deposit and withdraw.
- Per-depositor balances and unlock times.

## Tests

Run `forge build` and `forge test` to execute the Foundry test suite covering early withdrawal, exact unlock, partial withdrawal, unauthorized access, transfer-failure rollback, reentrancy protection, and state-after-transfer verification.

## Files

- `foundry.toml` — Foundry project configuration.
- `src/TimeLockVault.sol` — The vault contract and helper receiver contracts.
- `test/TimeLockVault.t.sol` — Foundry test suite.