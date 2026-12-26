# Pressure-Drop Utility Behaviour Specification

## Interfaces

- `darcyDropKpa(frictionFactor, lengthM, diameterM, densityKgM3, velocityMs)` returns a numeric pressure drop in kilopascals.
- `transitSeconds(distanceM, speedMs)` returns a numeric transit time in seconds.
- `sealHealthOk(pressureBar, minBar = 0.35, maxBar = 0.85)` returns a boolean indicating whether the pressure is acceptable.

## Data model

- All physical quantities are numeric values in SI-compatible units: metres, kilograms per cubic metre, metres per second, and bar.
- `darcyDropKpa` output is in kilopascals.
- `transitSeconds` output is in seconds.
- `sealHealthOk` uses an inclusive acceptable pressure interval from `minBar` to `maxBar` unless a later requirement specifies otherwise.

## Requirements

- `darcyDropKpa` shall compute the Darcy-Weisbach pressure drop and return it in kilopascals.
- `transitSeconds` shall return the time required to travel `distanceM` at `speedMs`, expressed in seconds.
- `transitSeconds` shall not accept a zero or negative `speedMs`; such input shall produce an error or otherwise defined invalid result rather than Infinity or NaN.
- `sealHealthOk` shall return true when `pressureBar` is within the configured bounds.
- `sealHealthOk` shall return false when `pressureBar` is below `minBar` or above `maxBar`.
- Default bounds for `sealHealthOk` shall be 0.35 bar and 0.85 bar.

## Formats

- Inputs and outputs are plain numbers.
- No textual, binary, or structured data format is specified by the supplied source.

## Errors

- `transitSeconds` must define behaviour for `speedMs` equal to zero or less than zero; the exact error mechanism is an open question.
- No error behaviour is specified for invalid numeric inputs to `darcyDropKpa` or `sealHealthOk`.

## Test cases

- `darcyDropKpa(0.02, 100, 0.1, 1000, 10)` shall return 1000.
- `transitSeconds(100, 10)` shall return 10.
- `transitSeconds(100, 0)` shall not return Infinity or NaN.
- `sealHealthOk(0.5)` shall return true.
- `sealHealthOk(0.2)` shall return false.
- `sealHealthOk(0.9)` shall return false.
