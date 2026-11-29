# Failure conditions

This page lists every error that MeteorTally can produce, when each one fires, and what the caller should do about it.

## TooMany

### When it fires

`TooMany` fires when `log` is called with a `count` outside the range 0 to 500 inclusive. A count of 501 or higher, or any value that does not fit the allowed range, causes this revert.

### What the caller should do

The caller should submit a new `log` call with a `count` between 0 and 500 inclusive. If the observer genuinely saw more than 500 meteors, they should split the observation into multiple entries, subject to the hourly cooldown rule.

## BadSky

### When it fires

`BadSky` fires when `log` is called with a `limitingMagX10` outside the range 10 to 75 inclusive. A value below 10 or above 75 causes this revert.

### What the caller should do

The caller should convert the limiting magnitude to tenths (for example, 5.8 becomes 58) and confirm the result is between 10 and 75 inclusive before calling `log` again.

## Cooldown(uint256 readyAt)

### When it fires

`Cooldown` fires when an observer calls `log` more than once within the same hour. The contract tracks the caller's last timestamp and rejects a second call until the hour has passed. `readyAt` is the timestamp at which the observer is permitted to log again.

### What the caller should do

The caller should wait until `readyAt` has passed, then submit the `log` call again. The caller can check the current block time against `readyAt` before retrying to avoid another revert.

## NoSuchLog

### When it fires

`NoSuchLog` fires when `logAt(uint256 k)` is called with an index `k` that is greater than or equal to the number of stored log entries.

### What the caller should do

The caller should first call `logs()` to learn how many entries exist, then call `logAt` with an index strictly less than that number.

## Open questions

- The brief does not specify whether these errors are custom Solidity errors, require statements, or revert strings.
- The brief does not specify the exact hour boundary used for the cooldown (for example, whether it is wall-clock hours or 3600-second sliding windows from the last log).
- The brief does not specify how `readyAt` is computed or returned to the caller.