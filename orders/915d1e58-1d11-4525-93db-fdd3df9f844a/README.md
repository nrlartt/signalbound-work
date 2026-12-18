# VatPhOracle

VatPhOracle is an indigo dye-vat pH consensus contract for the Willowloom Textile Guild. Three digital pH probes submit readings scaled by 100 (so pH 11.20 is 1120), and dyers check whether the vat is reduced and ready for dipping.

## Example

The guild configures the oracle with three sensors, a freshness window of 3600 seconds, and an acceptable range of pH 10.00 to pH 12.00 (1000 to 1200).

The probes submit:

- Sensor A: 1080 (pH 10.80)
- Sensor B: 1110 (pH 11.10)
- Sensor C: 1350 (pH 13.50)

All three readings are fresh, so `vatState()` reports `fresh = 3`. The median of 1080, 1110 and 1350 is **1110** (pH 11.10), which falls inside [1000, 1200], so `ready = true`.

## Rules

- `submit` is restricted to the three constructor sensors; readings must be 0-1400.
- `vatState()` never reverts and returns freshness, median pH, and readiness.
- With fewer than two fresh readings, `medianPh` is 0 and `ready` is false.
- `requireReady()` reverts `StaleVat` below two fresh readings and `OutOfRange` outside the bounds.

Run `forge build` and `forge test` to verify.
