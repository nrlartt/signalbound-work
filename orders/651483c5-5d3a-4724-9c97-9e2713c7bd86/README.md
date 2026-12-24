# CryoTelemetryRegistry

A Solidity 0.8.24 Foundry package for the Chajnantor Submillimeter Array that lets observatory technicians log liquid-helium cryostat health across up to 32 radio dishes.

## Contract

`src/CryoTelemetryRegistry.sol` — `CryoTelemetryRegistry`

- Constructor sets `operator = msg.sender` and `warmThresholdMilliK` (must be between 4200 and 15000 mK, else reverts `InvalidThreshold`).
- `recordCryo(uint8 dishId, uint32 stage4K_mK, uint32 vacuumMicroPa, uint16 compressorW)` — only operator; dishId must be 1..32; stage4K_mK must be > 0 and <= 300000; updates the latest reading struct with `uint64(block.timestamp)` and increments `dishReadingCount[dishId]`.
- Emits `CryoRecorded(uint8 indexed dishId, uint32 stage4K_mK, uint32 vacuumMicroPa, bool warmAlert)` where `warmAlert` is true when `stage4K_mK > warmThresholdMilliK`.
- View helpers `getLatest(uint8 dishId)` and `checkWarm(uint8 dishId)`.
- `setWarmThreshold(uint32 nextMilliK)` restricted to operator.

## Tests

`test/CryoTelemetryRegistry.t.sol` — seven Foundry tests covering valid logging, warm alert flagging, out-of-range dishId/threshold reverts, unauthorized caller reverts, threshold updates, and invalid stage temperature reverts.

## Build and Test

```bash
forge build
forge test
```

No RPC endpoints, private keys, or broadcast scripts are included.
