# SignalGauge

A telegraph-line health reading built from both ends of the line.

## Units

- `decibelsX10`: signal strength in decibels multiplied by 10, so 500 means 50.0 dB.
- `maxAge`: maximum age of a reading in seconds before it is considered stale.
- `minSignal`: minimum acceptable decibelsX10 for a station to count as strong.
- `maxImbalance`: maximum allowed difference between the two fresh readings before the line is flagged lopsided.

## Two-ended rule

`report(uint16 decibelsX10)` may be called only by `stationA` or `stationB` (set in the constructor). Each station keeps its own latest value and timestamp. `line()` returns `(bool up, uint16 weaker, bool lopsided, uint8 freshCount)`:

- `freshCount` counts stations whose reading is no older than `maxAge`.
- `up` is true only when both stations are fresh and both are at least `minSignal`.
- `weaker` is the lower of the fresh readings, or 0 when none are fresh.
- `lopsided` is true when both are fresh and differ by more than `maxImbalance`.

`line()` never reverts.

## Imbalance flag example

With `maxImbalance = 50`: station A reports 500 and station B reports 600. The difference is 100, which is more than 50, so `lopsided` is true even though `up` is also true. If B reports 550 instead, the difference is exactly 50, so `lopsided` is false.

## requireUp

`requireUp()` reverts with `LineDown(uint8 freshCount, uint16 weaker)` when `up` is false, reporting how many stations were fresh and the weaker reading.

## Tests

Run `forge test`. Required tests include `test_up_when_both_fresh_and_strong`, `test_down_when_one_stale`, `test_down_when_one_weak`, `test_min_signal_inclusive`, `test_weaker_reports_lower`, `test_lopsided_over_imbalance`, `test_not_lopsided_at_imbalance`, `test_no_reports_zero_fresh`, `test_require_up_reports_details`, `test_not_station_reverts` and `test_bad_signal_1201`.