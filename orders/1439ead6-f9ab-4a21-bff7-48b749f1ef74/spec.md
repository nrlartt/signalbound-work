# Specification

## Interfaces

The distributor accepts a pool amount, a collection of participants, and an optional cap in basis points. It returns an object containing the total distributed amount, remaining dust, and a list of participant payouts.

## Data model

A participant has an identifier and a volume. A payout has an identifier and an amount. The result has distributed, dust, and payouts fields.

## Requirements

1. Participants with non-finite or non-positive volume are excluded from distribution.
2. If the pool amount is less than or equal to zero, or the total valid volume is less than or equal to zero, no payouts are made.
3. In the no-payout case, distributed is zero and dust is the pool amount if positive, otherwise zero.
4. Each valid participant's uncapped share is the floor of pool amount times participant volume divided by total valid volume.
5. Each payout is the lesser of the uncapped share and the per-user maximum.
6. The per-user maximum is the floor of pool amount times cap basis points divided by 10000.
7. The default cap is 5000 basis points.
8. distributed is the sum of all payout amounts.
9. dust is pool amount minus distributed.
10. Payouts are returned in the same order as valid participants appear in the input.

## Formats

Volumes, amounts, pool amounts, and basis points are numeric values. Identifiers are carried through unchanged from participant input to payout output. The result is an object with numeric distributed and dust fields and an array of payout objects.

## Errors

The specification does not define explicit error throwing for invalid inputs. Behaviour for malformed participants, non-numeric pool amounts, non-array participant collections, or non-finite caps is unspecified.

## Test cases

1. Given a positive pool and participants with positive finite volumes, each payout equals floor(pool * volume / totalVolume), capped by floor(pool * capBps / 10000).
2. Given pool amount zero or negative, the result has distributed zero, dust max(0, pool), and no payouts.
3. Given no valid participants, the result has distributed zero, dust max(0, pool), and no payouts.
4. Given one participant with volume 1 and pool 10, the payout is 10 and dust is 0.
5. Given two participants with equal volumes and pool 10, each payout is 5 and dust is 0.
6. Given volumes that produce a non-integer quotient, the remainder remains as dust.
7. Given a cap lower than an uncapped share, the payout is limited to the cap and dust increases accordingly.
8. Given a participant with volume 0, that participant is excluded and receives no payout.