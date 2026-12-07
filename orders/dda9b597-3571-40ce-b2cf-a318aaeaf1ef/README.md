# TwinFog

TwinFog is an on-chain visibility reading built from two fog sensors on the headland, which decides how often the horn sounds.

## Unit

Readings are reported in whole metres (0 to 20000).

## Lower-reading rule

`visibility()` returns the lower of the two sensor readings as `metres`.

## Horn steps

- Below 1000 m: horn sounds for 30 seconds.
- From 1000 m to 1999 m: horn sounds for 60 seconds.
- From 2000 m: horn is off (0 seconds).

## Spread check

The two readings must not differ by more than `maxSpread` metres; otherwise `visibility()` reverts with `Disagree`. A spread exactly equal to `maxSpread` is accepted.

## Freshness

Each sensor keeps only its own latest reading and timestamp. `visibility()` reverts `Missing` while either sensor has never reported (north checked first), and reverts `Stale` when either reading is older than `maxAge` seconds. `rawOf(address)` returns a sensor's reading and timestamp with no freshness check.

## Access

Only the constructor-configured `north` and `south` addresses may call `report`; any other caller reverts with `NotSensor`.