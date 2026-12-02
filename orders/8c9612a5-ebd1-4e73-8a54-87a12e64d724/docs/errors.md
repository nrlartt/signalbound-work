# Errors

EscapementBank defines four custom errors that clients may catch. Each error corresponds to a specific validation failure described in the brief.

## NoType

- **Trigger**: called when `typeHash` is the zero bytes32 value (`0x0000000000000000000000000000000000000000000000000000000000000000`).
- **Purpose**: Prevents filing a deposit without a meaningful type identifier.

## BadKind

- **Trigger**: called when `kind` is not one of the four valid values: 1 (anchor), 2 (deadbeat), 3 (cylinder), or 4 (detent).
- **Purpose**: Enforces the kind enumeration defined in the brief.

## BadTeeth

- **Trigger**: called when `teeth` is outside the inclusive range 5–200.
- **Purpose**: Ensures the teeth count is within the allowed bounds.

## AlreadyFiled

- **Trigger**: called when `typeHash` is already present in the deposit mapping.
- **Purpose**: Prevents duplicate filings of the same escapement type.

## UnknownDeposit

- **Trigger**: called by `cite` or `record` when the supplied deposit ID `n` does not correspond to a stored deposit.
- **Purpose**: Guards against operating on non‑existent deposits.

## Open Questions

- The brief does not specify whether `UnknownDeposit` should also revert on out‑of‑range ID types (e.g., ID 0 if IDs start at 1); the natural assumption is that any non‑existent ID triggers the error.