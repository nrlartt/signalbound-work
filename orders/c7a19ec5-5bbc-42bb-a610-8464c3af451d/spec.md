# Specification

## Interfaces

The system provides one operation, allocateDutchAuction, taking startPrice, endPrice, startTs, endTs, nowTs, totalSupply, and bids. It returns an object containing currentPrice, remaining, and allocations.

## Data model

- Bid: an object with id, maxPrice, qty, and ts.
- Allocation: an object with id, filled, unitPrice, and cost.
- Result: an object with currentPrice, remaining, and allocations.

## Requirements

1. Compute the auction duration as endTs minus startTs.
2. Clamp nowTs to the inclusive interval from startTs to endTs.
3. If duration is less than or equal to zero, set currentPrice to endPrice.
4. Otherwise set currentPrice to the floor of startPrice minus ((startPrice minus endPrice) times (clamped timestamp minus startTs)) divided by duration.
5. A bid is eligible when its maxPrice is greater than or equal to currentPrice and its qty is greater than zero.
6. Eligible bids are ordered by descending maxPrice, then ascending ts.
7. Allocation begins with remaining supply equal to totalSupply.
8. For each eligible bid in order, if remaining supply is less than or equal to zero, stop allocating.
9. Otherwise fill the minimum of the bid quantity and remaining supply.
10. Record each fill with the bid id, filled quantity, current unit price, and cost equal to filled quantity times current unit price.
11. Subtract each filled quantity from remaining supply.
12. Return the current price, remaining supply, and allocation list.

## Formats

- Prices and quantities are numeric values.
- Timestamps are numeric values.
- The result allocations are an ordered list in allocation order.
- Costs are numeric values derived from filled quantity and unit price.

## Errors

No explicit error behaviour is specified by the source. Invalid, missing, or malformed inputs are unspecified.

## Test cases

1. With a positive duration and nowTs before startTs, currentPrice equals startPrice.
2. With a positive duration and nowTs after endTs, currentPrice equals endPrice.
3. With a non-positive duration, currentPrice equals endPrice regardless of timestamps.
4. A bid whose maxPrice is below currentPrice receives no allocation.
5. A bid whose qty is zero or negative receives no allocation.
6. Bids are allocated in descending maxPrice order.
7. Bids with equal maxPrice are allocated in ascending timestamp order.
8. Allocation stops when total supply is exhausted.
9. The final allocation may be partial when remaining supply is less than a bid quantity.
10. remaining equals totalSupply minus the sum of all filled quantities.
11. Each allocation cost equals its filled quantity times currentPrice.