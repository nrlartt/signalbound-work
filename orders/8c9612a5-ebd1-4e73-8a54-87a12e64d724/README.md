# EscapementBank Manual

This manual documents the EscapementBank contract as specified in the paid brief. The contract manages deposits of escapement types and tracks citation counts.

## Overview

EscapementBank is a stateless, ownerless contract that accepts deposits keyed by a type hash, a kind identifier, and a teeth count. Each deposit receives a unique, monotonically increasing ID starting from 1. The contract enforces strict validation on kind and teeth values and prevents re‑filing of the same type hash.

## Files

- `README.md` – this overview
- `docs/reference.md` – complete function specification
- `docs/errors.md` – revert error explanations
- `docs/events.md` – event subscription guidance
- `docs/bench-guide.md` – maker‑focused reference for kinds, teeth, and type‑hash hashing

## Open Questions

- The brief does not specify a `name` or `symbol` for the contract; these are left unspecified.
- No guidance is given on whether the contract should be upgradeable or proxyable; the brief states there is no owner or constructor.
- The exact gas cost of each operation is not provided; the brief only describes behaviour, not performance targets.