# specification

## Interfaces

The module exposes four functions: clearAt(kind, arriveIso), waitMinutes(kind, arriveIso, nowIso), earliestNext(kind, previousClearIso) and levelLabel(cm).

## Data model

Valid kinds are narrow, wide, tug and unpowered. Each kind has a slot length in minutes and a gap length in minutes. Water level is a whole number of centimetres, zero or greater.

## Requirements

clearAt accepts a valid kind and an arrival timestamp, adds the kind's slot length to the arrival, and returns the resulting clear time as an ISO 8601 local-style string ending in Z, truncated to minutes.

waitMinutes accepts a valid kind, an arrival timestamp and a now timestamp. If now is before arrival it fails. Otherwise it subtracts whole elapsed minutes from the kind's slot length and returns the remaining minutes, or zero when none remain.

earliestNext accepts a valid kind and a previous clear timestamp, adds the kind's gap length, and returns the next available clear time in the same timestamp format.

levelLabel accepts a non-negative whole centimetre value and returns short below 80, workable below 140, full below 200, and flood at 200 or above.

## Formats

Timestamps are strings in the form YYYY-MM-DDTHH:MMZ with exactly two digits for month, day, hour and minute, a literal T separator and a trailing Z. The value must represent a real calendar date and time; invalid or non-existent values are rejected. Water level is an integer number of centimetres.

## Errors

An unknown kind, including any inherited object key, produces an error. A malformed or impossible timestamp produces an error. A now timestamp before the arrival timestamp produces an error. A water level that is negative or not a whole number produces an error.

## Test cases

clearAt with narrow, wide, tug and unpowered at 2027-03-18T09:00Z each returns a clear time equal to the arrival plus the kind's slot length.

clearAt with narrow at 2028-02-29T08:30Z returns a valid leap-day clear time.

clearAt with kind Narrow fails.

clearAt with kind toString fails.

clearAt with narrow at 2027-02-30T09:00Z fails because that date does not exist.

clearAt with narrow at 2027-03-18T9:00Z fails because the hour is not zero-padded.

clearAt with narrow and a numeric timestamp fails because a string is required.

waitMinutes with narrow from 09:00 to 09:19 returns 1.

waitMinutes with narrow from 09:00 to 09:20 returns 0.

waitMinutes with narrow from 09:00 to 09:21 returns 0.

waitMinutes with wide from 09:00 to 09:10 returns 25.

waitMinutes with tug when now equals arrival returns 50.

waitMinutes with unpowered when now is one minute before arrival fails.

earliestNext after each narrow, wide, tug and unpowered clear result at 09:00Z returns that clear time plus the kind's gap length.

levelLabel at 0 returns short.

levelLabel at 79 returns short.

levelLabel at 80 returns workable.

levelLabel at 139 returns workable.

levelLabel at 140 returns full.

levelLabel at 199 returns full.

levelLabel at 200 returns flood.

levelLabel at −1 fails.

levelLabel at 1.5 fails.