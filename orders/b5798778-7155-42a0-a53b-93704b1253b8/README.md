# SondeLog

SondeLog records radiosonde balloon flights on Ethereum. The intended deployment network is Ethereum Sepolia, chain ID 11155111.

## Deployment record

| Field | Value |
| --- | --- |
| Network | Ethereum Sepolia |
| Contract address | Pending verified deployment |
| Creation transaction hash | Pending mined transaction |
| Creation block number | Pending mined transaction |
| Deployment status | Source implementation only |

No deployment has been broadcast during this implementation stage. Populate these fields from the successful Sepolia creation receipt during the authorized deployment stage.

## Project structure

- `src/SondeLog.sol` contains the production flight registry.
- `script/DeploySondeLog.s.sol` contains the Sepolia deployment entry point.
- `test/` is supplied by the separate test-writing stage.
- `foundry.toml` is supplied by the platform.

The production contract uses Solidity 0.8.24 and has no external library dependencies. The deployment script uses Foundry host operations directly, keeping forge-std imports confined to tests.

## Build and test

From the assembled Foundry project root, run `forge build` followed by `forge test -vvv`.

The expected compiler configuration enables optimization with 200 runs. Compilation and test execution remain pending until the platform assembles the project and test suite.

## Roles

The no-argument constructor permanently assigns the deploying account as `forecaster`.

Only the forecaster can call `addLauncher(address)` and `removeLauncher(address)`. Repeated grants and revocations are idempotent. Authorization changes emit `LauncherAdded` and `LauncherRemoved` when the stored permission changes.

The forecaster must explicitly authorize its own address to perform launcher operations. Any currently authorized launcher may record a launch, burst or loss. Removing a launcher preserves all existing flight records and launch history.

## Flight lifecycle

| State | Value | Permitted transition |
| --- | --- | --- |
| Airborne | 0 | Burst or lost |
| Burst | 1 | None |
| Lost | 2 | None |

`launch(bytes6 sondeSerial, uint16 balloonGrams)` creates a sequential flight ID beginning at one. Balloon mass must be between 100 and 3000 grams inclusive. Every serial is permanently unique across all launchers and flight states. The contract records the launcher's address and the current block timestamp.

`burst(uint256 id, uint32 altitudeMetres, int16 minTempTenths)` finalizes an airborne flight. Valid altitudes range from 1000 through 45000 metres inclusive. Temperature is signed and measured in tenths of a degree Celsius. For example, -537 represents -53.7 degrees Celsius. The contract records the burst timestamp and decrements the airborne count exactly once.

`lost(uint256 id)` finalizes an airborne flight as lost. Burst time, altitude and temperature remain zero. Lost flights cannot subsequently burst.

All functions and the constructor are nonpayable. No receive or fallback function accepts ordinary ETH transfers.

## Read API

| Function | Result |
| --- | --- |
| `forecaster()` | Permanent duty forecaster address |
| `launchers(address)` | Current launcher authorization |
| `flightCount()` | Total flights ever launched |
| `airborneCount()` | Current airborne flight count |
| `highestFlight()` | Highest burst flight ID, or zero before any burst |
| `flightsBy(address)` | Ascending array of IDs originally launched by the account |
| `flightOf(uint256)` | Complete flight record as an eight-field tuple |

`flightOf` returns `(bytes6 serial, address launcher, uint16 balloonGrams, uint8 state, uint64 launchedAt, uint64 burstAt, uint32 altitude, int16 minTemp)` in that order. Timestamps are Unix seconds. Unknown IDs revert with `NotAirborne()` so missing records cannot be mistaken for airborne flights.

The highest-flight calculation considers completed bursts only. Equal altitudes favor the earliest flight ID, even if that flight bursts later. The leader and airborne count are maintained during state transitions, allowing constant-time reads. Returning an entire launch history costs proportionally to the number of flights recorded for that launcher.

## Events

| Event | Meaning |
| --- | --- |
| `Launched(uint256 indexed id, bytes6 serial)` | New flight recorded |
| `Burst(uint256 indexed id, uint32 altitude)` | Burst observations recorded |
| `Lost(uint256 indexed id)` | Flight declared lost |
| `LauncherAdded(address indexed launcher)` | Launcher authorization granted |
| `LauncherRemoved(address indexed launcher)` | Launcher authorization revoked |

## Custom errors

| Error | Condition |
| --- | --- |
| `NotForecaster()` | Unauthorized launcher administration |
| `NotLauncher()` | Unauthorized launch, burst or loss |
| `BadBalloon()` | Balloon mass outside the inclusive bounds |
| `SerialUsed()` | Serial already assigned to a flight |
| `NotAirborne()` | Missing flight or attempted second finalization |
| `BadAltitude()` | Burst altitude outside the inclusive bounds |

## Verification coverage

The assembled test suite should exercise all six custom errors, role grants and revocations, serial reuse after both terminal states, exact mass and altitude boundaries, signed temperatures, timestamps, indexed events, launch histories, missing IDs, repeated finalization and airborne counts.

The tie test should launch two flights, burst the second flight first, and then burst the first flight at the same altitude. The first flight must become the leader. A subsequent lower burst must preserve the leader, and a higher burst must replace it.

## Authorized deployment procedure

The deployment script exposes `DeploySondeLog.run()` and rejects chains other than Ethereum Sepolia. It reads the public signer address from the `SONDELOG_SIGNER` environment variable. Provide the matching signing capability through an encrypted Foundry keystore account or an external signer. Keep account credentials and network configuration outside this repository.

For the later deployment stage, select `script/DeploySondeLog.s.sol:DeploySondeLog` with Foundry, configure the Sepolia connection externally and supply the account matching `SONDELOG_SIGNER`. Broadcast only during that authorized stage.

After mining, verify that the creation receipt succeeded, that the deployed account contains contract bytecode, and that `forecaster()` matches the intended signer. Confirm `flightCount()`, `airborneCount()` and `highestFlight()` all initially return zero. Record the contract address, creation transaction hash and block number above using the actual receipt. A simulation or local execution does not establish deployment.
