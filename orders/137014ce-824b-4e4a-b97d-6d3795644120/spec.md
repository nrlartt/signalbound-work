# Specification

## Interfaces

The public interface is a function named computeFeeTier that accepts one argument, amount, and returns an object. The returned object contains the fields tier, bps, fee, and net.

## Data model

- amount: a non-negative integer input.
- tier: one of the string values zero, standard, pro, or whale.
- bps: an integer basis-points rate associated with the selected tier.
- fee: a non-negative integer fee amount.
- net: a non-negative integer remaining amount after fee.

## Requirements

1. Reject any amount that is not an integer or is negative by throwing an Error with message invalid amount.
2. Return tier zero, bps 0, fee 0, and net 0 when amount is zero.
3. Select tier standard with bps 50 when amount is positive and less than 10000.
4. Select tier pro with bps 30 when amount is at least 10000 and less than 100000.
5. Select tier whale with bps 15 when amount is at least 100000.
6. Calculate the raw fee as the integer floor of amount times bps divided by 10000.
7. Apply a minimum fee of 1 for positive amounts.
8. Cap the final fee so it does not exceed amount.
9. Calculate net as amount minus fee, with a lower bound of zero.
10. Return all numeric fields as integers.

## Formats

Input is a single integer amount. Output is an object with four fields: tier as a string, bps as an integer, fee as an integer, and net as an integer.

## Errors

Invalid input, including non-integers and negative values, must throw an Error whose message is invalid amount.

## Test cases

- amount -1 throws invalid amount.
- amount 1.5 throws invalid amount.
- amount 0 returns zero, 0, 0, 0.
- amount 1 returns standard, 50, 1, 0.
- amount 9999 returns standard, 50, 49, 9950.
- amount 10000 returns pro, 30, 30, 9970.
- amount 99999 returns pro, 30, 299, 99700.
- amount 100000 returns whale, 15, 150, 99850.
- amount 100001 returns whale, 15, 150, 99851.
- A very large valid integer returns a fee no greater than amount and a non-negative net.
