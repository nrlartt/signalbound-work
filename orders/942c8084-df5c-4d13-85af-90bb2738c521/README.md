# HumidityGate

Workshop humidity oracle for glue-up decisions.

## Units

- `rhX10`: relative humidity times ten, so `400` means 40.0% RH and `650` means 65.0% RH.
- `maxGapX10`: maximum allowed difference between the two sensors, in the same tenths-of-a-percent units.
- `maxAge`: maximum age of the older reading in seconds.

## Trust boundary

Two sensors, `sensorA` and `sensorB`, are fixed at construction. Only those addresses may call `push`. A value is trusted only when both sensors have pushed, the older reading is no older than `maxAge`, and the two readings differ by no more than `maxGapX10`.

`reading()` returns the average of the two readings rounded down and the timestamp of the older reading. It reverts `MissingSensor` if either sensor has never pushed, `Stale` if the older reading is beyond `maxAge`, and `Disagree` if the sensors differ by more than `maxGapX10`.

Disagreement blocks the feed because a glue-up decision must not rest on a single possibly faulty sensor; when the sensors cannot confirm each other, the contract refuses to answer rather than risk curing glue in the wrong humidity.

`glueOk()` returns true exactly when `reading()` would succeed and the averaged humidity is between 400 and 650 inclusive (40.0% to 65.0% RH).

## Tests

Run with `forge test`. The suite covers agreeing sensors, odd-sum rounding down, disagreement, missing sensor, staleness after a warp, unauthorized writers, out-of-range readings, and the `glueOk` band edges at 399, 400, 650 and 651.