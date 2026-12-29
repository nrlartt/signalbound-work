# Bamboo-Gabion Crew Maintenance

Small two-contract Foundry project (Solidity ^0.8.24) for bamboo-gabion maintenance crews on a fictional cooperative inspired by the Dujiangyan river works.

## Contracts

- `src/CrewRoll.sol` — membership roll for dredging crews, capped at 64. Joining requires sponsorship from two existing member crews. The first three crews are named in the constructor. Members can leave voluntarily.
- `src/ShiftBook.sol` — immutable reference to `CrewRoll`. Lets member crews claim numbered river segments for one winter maintenance season (`SEASON = 1`).

## Rules

- One open claim per crew.
- A second crew must co-sign completion.
- A claim left open longer than its deadline can be taken over by any other member.
- Leaving the roll forfeits open claims (a departed crew's open claim can be forfeited via `forfeitOnLeave`).
- No funds held, no token minted, no override key after deployment.

## Tests

- `test/CrewRoll.t.sol` — unit tests and fuzz/property tests around sponsorship (F1).
- `test/ShiftBook.t.sol` — unit tests and fuzz/property tests around co-signing and takeover (F1).

## Build & Test

```sh
forge build
forge test
```
