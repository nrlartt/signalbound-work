# VatSmoother

A Solidity oracle feed that publishes an exponentially smoothed vat temperature.

## Unit

Tenths of a degree Celsius. Valid readings are 100..900 inclusive (10.0°C to 90.0°C).

## Smoothing formula

The first report sets the smoothed value to itself. Every later report sets

smoothed = (3 * smoothed + reading) / 4

using integer division, rounding down.

## Access

Only the constructor-supplied probe may call `report`.

## Staleness

`smoothedNow()` returns `(value, updatedAt)` and reverts `Stale(updatedAt)` when the value is older than `maxAge` seconds, or `NeverReported()` before the first report. `rawLast()` returns the last raw reading regardless of staleness and reverts `NeverReported()` if no report has been made. `inDyeRange()` is true for a fresh smoothed value from 600 to 800 inclusive.