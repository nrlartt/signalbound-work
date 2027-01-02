# Specification

## Interfaces

- computeRetrySchedule(attempts, baseMs = 500, maxMs = 10000, factor = 2)
- Returns an array of schedule entries.
- Returns an empty array when attempts is not an integer or is less than or equal to zero.

## Data model

- A schedule entry contains:
  - attempt: a positive integer identifying the attempt number, starting at 1.
  - delayMs: a numeric delay in milliseconds.
- The schedule is an ordered list of entries, one per requested attempt.

## Requirements

- The number of returned entries equals attempts when attempts is a positive integer.
- Attempt numbers are sequential from 1 through attempts.
- The unclamped delay for attempt n is floor(baseMs * factor^(n-1)).
- Each delay is clamped to be at least 0 and at most maxMs.
- The default base delay is 500 ms.
- The default maximum delay is 10000 ms.
- The default growth factor is 2.
- No jitter is applied.
- No additional maximum-attempt cutoff is applied beyond the supplied attempts value.

## Formats

- Input: a count of attempts plus optional numeric delay parameters.
- Output: an array of objects with attempt and delayMs fields.
- Delays are expressed in milliseconds.

## Errors

- Invalid attempt counts are not thrown; they produce an empty schedule.
- The source does not specify validation or error behaviour for invalid baseMs, maxMs, or factor values.

## Test cases

- attempts 0 returns an empty array.
- attempts -1 returns an empty array.
- attempts 1.5 returns an empty array.
- attempts 1 with defaults returns one entry with attempt 1 and delayMs 500.
- attempts 3 with defaults returns delays 500, 1000, and 2000.
- attempts 5 with defaults returns a final delay clamped to 10000.
- A negative raw delay is clamped to 0.
- A delay above maxMs is clamped to maxMs.
- Open question: behaviour for NaN, Infinity, and negative delay parameters is unspecified.