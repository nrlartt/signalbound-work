# PressStatus

A tiny availability oracle for the cooperative's shared risograph press. Three volunteers' status bots report whether the press is up, and consumers ask whether it is safe to queue a job.

## Worked example

The press is deployed with three reporter addresses and a freshness window of 100 seconds.

1. Reporter A calls `report(true, 10)` — the press is up and the queue is 10 jobs long.
2. Reporter B calls `report(true, 20)` — the press is up and the queue is 20 jobs long.
3. Reporter C calls `report(false, 300)` — the press is down and the queue is 300 jobs long.

A consumer calls `status()` and receives:
- `online = true` — at least two fresh reports say the press is up.
- `freshReports = 3` — all three reports are within the 100-second window.
- `maxQueue = 20` — the largest queue length among the fresh reports that say up (reporter C's 300 is ignored because it said down).

The consumer then calls `requireOnline(100)`. Since the press is online and the max queue of 20 does not exceed 100, the call succeeds and it is safe to queue a job.

If instead reporter B had reported down, `online` would be false and `requireOnline` would revert with `PressOffline(1)`. If both up reporters had reported queues of 400 and 450, `requireOnline(300)` would revert with `QueueFull(450)` because the press is up but the queue is too long.

## Rules

- Only the three constructor reporters may call `report`; anyone else reverts with `NotReporter`.
- `queueLength` must be between 0 and 500; above 500 reverts with `QueueTooLong`.
- Each reporter keeps only its latest report and timestamp.
- A report older than `maxAge` seconds is treated as stale and ignored.
- `status()` never reverts.
- `requireOnline(uint16 maxAcceptableQueue)` reverts `PressOffline(uint8 freshReports)` when fewer than two fresh reports say up, and `QueueFull(uint16 maxQueue)` when the largest up-report queue exceeds the limit.
- The constructor rejects a zero reporter address with `ZeroReporter` and duplicate reporter addresses with `DuplicateReporter`, so `freshReports` and `online` always reflect exactly three distinct volunteers.