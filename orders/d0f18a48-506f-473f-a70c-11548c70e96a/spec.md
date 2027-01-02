# Specification

## Interfaces

- `createMedianFilter(windowSize = 5, maxStepBps = 2000)` creates an independent filter instance.
- The returned `push(value)` accepts one numeric value and returns a result object.
- A rejected input returns `{ accepted: false, median: null }`.
- An accepted input returns `{ accepted: true, count, median }`, where `count` is the current number of retained samples.

## Data model

- Each instance retains an ordered list of accepted samples.
- The list has a maximum length determined by `windowSize`.
- When a new accepted sample exceeds the maximum length, the oldest retained sample is removed.
- The median is derived from the current retained samples, not from rejected inputs.

## Requirements

- Non-finite or non-positive inputs must be rejected without changing retained samples.
- If retained samples exist, a new input must be rejected when its relative step from the most recent retained sample exceeds `maxStepBps`.
- The relative step is calculated as the floor of `abs(value - previous) * 10000 / previous`.
- Accepted inputs must be retained in arrival order.
- Retained samples must be evicted in FIFO order once the window is full.
- The median must be calculated from a sorted copy of retained samples.
- For an odd number of retained samples, the median must be the middle value.
- For an even number of retained samples, the median must be the floor of the average of the two middle values.
- Rejected inputs must not affect retained samples or the median.

## Formats

- Inputs are JavaScript numbers.
- Outputs are plain objects with boolean `accepted`, numeric or null `median`, and numeric `count` on acceptance.
- The step threshold is expressed in basis points relative to the previous accepted value.

## Errors

- The filter does not throw for the specified invalid numeric inputs; it returns a rejection result.
- Behaviour for invalid configuration values is unspecified.
- Behaviour for non-number inputs is unspecified.

## Test cases

- Pushing a non-finite value returns rejection and leaves samples unchanged.
- Pushing zero or a negative value returns rejection and leaves samples unchanged.
- Pushing a value whose step exceeds the threshold returns rejection and leaves samples unchanged.
- Pushing accepted values fills the window and then evicts the oldest value.
- Odd retained counts produce the middle sorted value as median.
- Even retained counts produce the floored average of the two middle sorted values as median.
- Multiple filter instances maintain independent sample histories.
