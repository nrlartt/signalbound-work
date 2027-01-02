# CheckInBeacon

CheckInBeacon is an Ethereum Sepolia onchain daily check-in and streak beacon contract.

## Overview

The contract supports a daily check-in flow and exposes status information for a participant. This documentation set covers the contract surface, UTC day-boundary behavior, event schema, JSON-RPC integration steps, and security assumptions.

## Contract Functions

- `checkIn`: records a participant's check-in for the current UTC day.
- `getStatus`: returns status information for a participant.

The exact function signatures, parameters, return types, and revert conditions are not specified in this brief and remain open questions.

## UTC Day-Boundary Rules

Check-ins are evaluated against UTC calendar days. A participant may check in once per UTC day, and streak behavior depends on consecutive UTC days. The exact timestamp calculation used to determine the current UTC day is not specified in this brief and should be confirmed against the deployed contract ABI or source.

## Event Schema

The contract emits a `CheckedIn` event when a check-in is recorded. The exact event parameters, indexed fields, and data types are not specified in this brief and remain open questions.

## Integration

See `docs/integration.md` for JSON-RPC integration steps.

## Security

See `docs/security.md` for security assumptions and open questions.

## Open Questions

- What is the deployed Sepolia contract address?
- What is the frontend host, if any, for this contract?
- What are the exact `checkIn` and `getStatus` signatures and return values?
- What are the exact `CheckedIn` event parameters?
- What is the exact UTC day-boundary calculation?