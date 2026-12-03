# Voter Guide

This guide walks a voter through casting a ballot, understanding what happens after the deadline, and turning raw tallies into whole‑number percentages.

## Picking an option number
When you call `vote(id, option)`, the `option` argument must be an integer from 0 up to `options – 1`. The contract enforces that `option < options`; if you pass a number equal to or larger than the allowed count the transaction will revert with **BadOption**. Always check the `options` value returned by the ballot before selecting your choice.

## What happens after endsAt
Once the current block time is at or after the ballot’s `endsAt`, the voting period is over. Further calls to `vote` will revert with **Closed**. At that point you can call `winner(id)` to learn which option received the most votes; if every option has zero votes the call will revert with **NoVotes**. A tie is resolved by choosing the lowest option number.

## Why a second vote fails
Each address may only vote once per ballot. The first successful `vote` transaction records the voter in the ballot’s internal voted‑tracker. A second call from the same address will revert with **AlreadyVoted**. This prevents double‑counting and ensures one‑person‑one‑vote per ballot.

## Turning tallies into percentages
The `tally(id, option)` function returns a raw vote count. To express that count as a whole‑number percentage of all votes in the ballot, use integer maths as follows:

1. Call `tally(id, option)` for every option to get each individual count.
2. Sum all the counts to obtain the total number of votes: `total = Σ tally(id, i)`.
3. Compute the percentage for each option: `percent = (tally * 100) / total`.
4. Because this is integer division, the result rounds down. If you need rounding to the nearest whole number, add half of the divisor before dividing: `percent = (tally * 100 + total / 2) / total`.

**Example** – a ballot with 3 options and vote counts `[40, 35, 25]`:
- `total = 40 + 35 + 25 = 100`
- Option 0: `(40 * 100 + 100 / 2) / 100 = (4000 + 50) / 100 = 40`%
- Option 1: `(35 * 100 + 100 / 2) / 100 = (3500 + 50) / 100 = 35`%
- Option 2: `(25 * 100 + 100 / 2) / 100 = (2500 + 50) / 100 = 25`%

The formula above works for any number of options and any distribution of votes, as long as `total` is non‑zero.