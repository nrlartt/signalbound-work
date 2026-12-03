# spec.md

## Interfaces

- `dyeGrams(woolGrams: number, shade: string): number` – Returns the rounded dye amount in grams. Accepts integer woolGrams in the inclusive range [50, 5000] and a shade name that must be one of "pale", "mid", "deep". Throws "weight?" if woolGrams is not an integer or is outside [50, 5000]. Throws "shade?" if shade is not a key of the SHADES map.
- `mordantGrams(woolGrams: number, shade: string): number` – Returns the ceiling of the mordant amount in grams. Same woolGrams and shade constraints as dyeGrams. Throws "weight?" and "shade?" respectively.
- `bathLitres(woolGrams: number): number` – Returns the ceiling of the bath water volume in litres. Accepts integer woolGrams in [50, 5000]. Throws "weight?" otherwise.
- `soakEnds(startStamp: string, minutes: number): string` – Returns an ISO‑style timestamp (YYYY‑MM‑DDTHH:MMZ) representing the end of the soak period. Requires `startStamp` to match the pattern `YYYY‑MM‑DDTHH:MMZ` with valid calendar date and hour in [0,23], minute in [0,59]. Requires `minutes` to be an integer in [15, 2880]. Throws "minutes?" if minutes is out of range or not an integer. Throws "stamp?" if the stamp is malformed.
- `lightfastLabel(rating: number): string` – Returns a text label for the rating. Accepts integer ratings 1–8: 1‑2 → "fugitive", 3‑4 → "fair", 5‑6 → "good", 7‑8 → "excellent". Throws "rating?" if rating is not an integer, or is outside [1, 8].

## Data model

- `SHADES`: a map with keys "pale", "mid", "deep". Each value has `dyePct` (percentage of wool weight for dye) and `mordantPct` (percentage of wool weight for mordant).
- Wool weight is an integer measured in grams, constrained to [50, 5000].
- Minutes are integers constrained to [15, 2880].
- Ratings are integers constrained to [1, 8].
- Timestamps are UTC ISO‑8601 strings in the form `YYYY‑MM‑DDTHH:MMZ`.

## Requirements

1. dyeGrams and mordantGrams must compute dye/mordant amount as `Math.round((woolGrams * shade.dyePct) / 100)` and `Math.ceil((woolGrams * shade.mordantPct) / 100)` respectively, using the SHADES percentages.
2. bathLitres must compute volume as `Math.ceil((woolGrams * 4) / 100)` (4 litres per 100 g wool).
3. soakEnds must add `minutes * 60_000` milliseconds to the parsed stamp and format the result with `fmt` (ISO date sliced to 16 characters + "Z").
4. lightfastLabel must return the label string for integer ratings 1‑8 and throw for all other inputs.
5. Input validation order: shade/shape checks precede weight checks, which precede minute/stamp/ rating checks where applicable.
6. Constructor‑style names (e.g. "toString", "Mid" with capital M) are rejected because `pickShade` validates against the exact keys of the SHADES object using `Object.hasOwn`; the comparison is case‑sensitive and does not coerce the argument to a string or prototype.
7. The timestamp `24:00` is not accepted because the parseStamp regex captures hour 00‑23 and the subsequent check rejects h > 23; there is no mapping from 24:00 to the next day at 00:00.

## Formats

- Dye and mordant amounts are integers (rounded/ceilinged).
- Bath volume is an integer (ceilinged).
- soakEnds returns a string in the format `YYYY‑MM‑DDTHH:MMZ`.
- lightfastLabel returns one of: "fugitive", "fair", "good", "excellent".
- Error messages are the literal strings "weight?", "shade?", "minutes?", "stamp?", "rating?".

## Errors

- "weight?" – thrown when woolGrams is not an integer or is outside [50, 5000].
- "shade?" – thrown when shade is not a key of SHADES.
- "minutes?" – thrown when minutes is not an integer or is outside [15, 2880].
- "stamp?" – thrown when startStamp does not match the expected timestamp pattern or contains an invalid date/time.
- "rating?" – thrown when rating is not an integer or is outside [1, 8].

## Test cases

1. `dyeGrams(500, "pale")` → 50
2. `dyeGrams(500, "mid")` → 15
3. `dyeGrams(500, "deep")` → 30
4. `dyeGrams(49, "pale")` → throws "weight?"
5. `dyeGrams(5001, "pale")` → throws "weight?"
6. `dyeGrams(500, "toString")` → throws "shade?"
7. `dyeGrams(500, "Mid")` → throws "shade?"
8. `mordantGrams(500, "pale")` → 40
9. `mordantGrams(250, "deep")` → 50
10. `bathLitres(500)` → 20
11. `bathLitres(49)` → throws "weight?"
12. `bathLitres(5001)` → throws "weight?"
13. `soakEnds("2027-09-14T08:30Z", 90)` → "2027-09-14T11:00Z"
14. `soakEnds("2027-09-14T23:50Z", 15)` → "2027-09-15T00:05Z"
15. `soakEnds("2028-02-28T22:00Z", 1500)` → "2028-03-13T06:00Z"
16. `soakEnds("2027-09-14T08:30Z", 14)` → throws "minutes?"
17. `soakEnds("2027-09-14T08:30Z", 2881)` → throws "minutes?"
18. `soakEnds("2027-09-14T24:00Z", 60)` → throws "stamp?"
19. `soakEnds("2027-02-30T08:30Z", 60)` → throws "stamp?"
20. `soakEnds("2027-09-14 08:30Z", 60)` → throws "stamp?"
21. `lightfastLabel(1)` → "fugitive"
22. `lightfastLabel(8)` → "excellent"
23. `lightfastLabel(0)` → throws "rating?"
24. `lightfastLabel(9)` → throws "rating?"
25. `lightfastLabel(4.5)` → throws "rating?"
