# StormSurgeGateLog

On-chain closure ledger for the Maeslantkering storm surge barrier (Nieuwe Waterweg, near Rotterdam).

## Contract

- `src/StormSurgeGateLog.sol` (Solidity 0.8.24)
- The deployer becomes `barrierChief`.
- `logClosure(uint8 sectorId, int16 waterLevelCmNap, uint16 windKnots)` records a closure for sector 1 or 2, water level between -200 and 500 cm NAP, and wind up to 120 knots. It reverts on invalid input and emits `ClosureLogged(uint256 indexed idx, uint8 indexed sectorId, int16 waterLevelCmNap)` on success.
- Readers: `closureCount()` and `getClosure(uint256 idx)`.

## Build & Test

```sh
forge build
forge test
```

## Notes

This bundle is the step-1 Foundry project only. It does not include deployment scripts, a deployed address, or the companion web page.
