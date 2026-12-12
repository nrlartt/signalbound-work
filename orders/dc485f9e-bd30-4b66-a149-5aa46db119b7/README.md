# aquarium-rules

A small ES module library implementing five rules from a behaviour specification (spec.md): feed amount, tank volume, ticket price, feeding schedule and tank code.

## Usage

    import { feedGrams, tankLitres, ticket, feedingAt, tankCode } from "aquarium-rules";

    feedGrams(10, 4);          // 1.2
    tankLitres(100, 50, 40);   // 180
    ticket(64, true);          // 550
    feedingAt(600);            // "Sharks"
    tankCode("reef", 3);       // "RF-03"

Invalid input throws an `Error` whose message is exactly one of `count?`, `size?`, `cm?`, `age?`, `member?`, `minute?`, `zone?`, `n?`.

Run the small demo with `npm start` (runs `node src/demo.mjs`).

## Tests

Run `npm test` (runs `node --test`). Tests are offline and need no dependencies. They are derived from the specification's test cases plus a few boundary cases implied by its ranges. They were written from the specification only; no comparison with any original was made.

## Open questions (the specification is silent)

- Error type: the spec gives messages only. This code throws plain `Error` with that message.
- Validation order when several arguments are invalid: the spec lists count before size, age before member, and zone before number, so this code checks in that order; the spec does not state it explicitly.
- Whether numeric strings, `NaN`, `Infinity` or other non-number types count as "non-integer": treated as invalid (anything failing `Number.isInteger`).
- Currency name/unit for `ticket` is not stated; a plain number is returned.
- Whether feedingAt should have feedings beyond the three listed, or windows overlapping: not specified; the three windows do not overlap.
- Rounding for feedGrams is implemented with integer arithmetic to avoid floating-point error; the final division by 10 yields a normal JavaScript number.

## What it cannot do

- No input parsing from text; arguments must already be of the right JavaScript type.
- Only the three feedings and four zones in the spec exist; none can be configured.
- No localisation or currency formatting.
- No verification against the original system has been done.
