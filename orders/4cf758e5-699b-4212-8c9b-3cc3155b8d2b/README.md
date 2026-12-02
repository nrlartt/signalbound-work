# PendulumBeat

PendulumBeat is a minimal Solidity oracle feed for a test pendulum's period.

## Units

Periods are recorded in tenths of a centisecond. One centisecond is 0.01 seconds,
so one tenth of a centisecond is 0.001 seconds. A posted value of 1000 means
100.0 centiseconds, i.e. 1.000 second.

## Writer

The constructor takes the timer address. Only that address may call `post`. Any
other caller reverts with `NotTimer`.

## Accepted range

A period must be between 800 and 1400 inclusive (80.0 to 140.0 centiseconds).
Values outside that range revert with `PeriodOutOfRange`.

## Step rule

After the first post, a new sample may not jump from the previous value by more
than `maxStepTenths`. A larger jump reverts with `StepTooLarge` and reports the
delta. A jump exactly equal to the cap is accepted.

## Staleness

`latestBeat` returns `(periodTenths, postedAt)` and reverts `NoPost` before the
first sample or `Stale(postedAt)` once the sample is older than `maxAge`
seconds. `inBeat` returns true only when a fresh sample satisfies
980 <= periodTenths <= 1020 (98.0 to 102.0 centiseconds).