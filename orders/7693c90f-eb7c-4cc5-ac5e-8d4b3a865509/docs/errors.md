# FeedRota errors

This page explains each error, what causes it and how a client should react.

## NotHead

Cause: the caller attempted a headKeeper-only function without being headKeeper.

Client reaction: confirm the signing address is headKeeper before retrying, or ask headKeeper to perform the operation.

## BadInterval

Cause: intervalMinutes was set outside the allowed range of 30 to 2880 minutes.

Client reaction: choose an interval within 30 to 2880 minutes and submit again.

## NotFeeder

Cause: the caller attempted feed without being a registered feeder.

Client reaction: ask headKeeper to add the address as a feeder, then retry.

## UnknownTank

Cause: the tank id supplied to feed does not exist.

Client reaction: call tankCount or tankOf to discover valid tank ids before feeding.

## TooSoon

Cause: feed was called when under half the interval has passed since the last feeding for that tank.

The error carries nextAt as uint256, which is the earliest timestamp at which the next feeding is permitted.

Client reaction: read nextAt from the error, wait until that time or later, then call feed again. Do not retry immediately, because the revert will repeat until nextAt is reached.