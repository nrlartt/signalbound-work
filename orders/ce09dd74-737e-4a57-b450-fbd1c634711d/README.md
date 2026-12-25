# ReceiverFluxRegistry

Foundry project implementing `ReceiverFluxRegistry` for the Ouarzazate Heliostat Solar Tower. It allows the plant control supervisor to record receiver-panel thermal flux readings across up to 16 vertical absorber panels, track defocus conditions, and update the peak flux limit.

## Contract

- `src/ReceiverFluxRegistry.sol`
  - Constructor sets `supervisor = msg.sender` and validates `peakFluxLimitKwM2` (600..1200 kW/m2).
  - `submitPanelFlux(uint8 panelId, uint16 fluxKwM2, uint16 tubeTempC, uint16 windKmh)` (supervisor only): validates panel id (1..16) and flux (<= 2000), stores the latest reading with `block.timestamp`, increments `readingTotal[panelId]`, and emits `PanelFluxLogged` with a `defocusAlert` when flux exceeds the peak limit.
  - `getPanelReading(uint8 panelId)` returns the latest panel reading.
  - `requiresDefocus(uint8 panelId)` returns whether the latest flux exceeds the peak limit.
  - `setFluxLimit(uint16 nextLimitKwM2)` (supervisor only) updates the peak flux limit within 600..1200.

## Tests

- `test/ReceiverFluxRegistry.t.sol` covers valid panel logs, defocus alert triggering, invalid panel id/limit reverts, unauthorized caller reverts, and limit updates. Tests are fully offline (no broadcast scripts).

## Build & Test

```bash
forge build
forge test
```
