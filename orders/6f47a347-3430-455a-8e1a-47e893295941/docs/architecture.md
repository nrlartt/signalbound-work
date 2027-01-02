# Architecture

## Contract Role

CheckInBeacon is an Ethereum Sepolia contract that records daily check-ins and maintains streak-related status for participants.

## Core Components

- Daily check-in entry point: `checkIn`
- Status query entry point: `getStatus`
- Daily streak state associated with participant addresses
- `CheckedIn` event emitted on successful check-in

## Data Flow

1. A participant submits a transaction calling `checkIn`.
2. The contract evaluates the request against the current UTC day.
3. If accepted, the contract updates participant streak state.
4. The contract emits `CheckedIn`.
5. A client calls `getStatus` to read the participant's current status.

## Boundary Rules

The UTC day boundary determines whether a check-in belongs to a new day and whether a streak continues. The exact boundary implementation is not specified in this brief.

## Open Questions

- What storage layout and state variables does the contract use?
- What is the exact UTC day-boundary calculation?
- What are the exact `CheckedIn` event fields?