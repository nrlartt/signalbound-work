# spec.md

## Interfaces

- `firstRake(pan: string, floodedOn: string): string` returns an ISO date string (YYYY-MM-DD) representing the first rake date. Throws `TypeError` if pan is not a known pan name, or `RangeError` if floodedOn is not a valid YYYY-MM-DD date.
- `rakeDates(pan: string, floodedOn: string, count: number): string[]` returns an array of ISO date strings. Throws `RangeError` if count is not an integer between 1 and 12 inclusive.
- `harvestKg(pan: string, areaM2: number, days: number): number` returns the total kilograms harvested. Throws `RangeError` if areaM2 is not a positive integer or days is not a non-negative integer.
- `brineBand(gramsPerLitre: number): string` returns one of "seawater", "weak", "strong" or "saturated". Throws `RangeError` if the argument is not a finite number, is negative, or is not a valid numeric type.

## Data model

- Pan types: `reservoir`, `crystalliser`, `evaporator`. Each has associated properties: fillDays (number of days to flood), rakeGap (days between rakes), kgPerM2Day (harvest rate per square metre per day).
- Date format: YYYY-MM-DD validated by constructing Date.UTC and confirming the month and day match the input.
- Area unit: square metres (m²). Days unit: whole days.
- Brine concentration unit: grams per litre (g/L).

## Requirements

1. firstRake must compute the first rake by adding fillDays days to the floodedOn date and returning the resulting date in YYYY-MM-DD format.
2. rakeDates must generate count rake dates starting from the first rake date, spaced by rakeGap days.
3. harvestKg must return areaM2 * kgPerM2Day * days, but only when areaM2 is a positive integer and days is a non-negative integer; otherwise throw.
4. brineBand must classify brine strength: ≤35 → "seawater", ≤120 → "weak", ≤250 → "strong", >250 → "saturated". Reject non-finite, negative or non-numeric inputs.
5. All pan lookups are case-sensitive; using a different case for a pan name results in a TypeError.
6. The date validator rejects dates that do not exist in the calendar (e.g., 2027-06-31).

## Formats

- Date input/output: YYYY-MM-DD (ISO local date format).
- Output of firstRake and rakeDates: array of date strings in YYYY-MM-DD format.
- harvestKg output: integer representing kilograms.
- brineBand output: one of the four literal strings "seawater", "weak", "strong", "saturated".

## Errors

- `RangeError` is thrown for invalid date strings, invalid count values, invalid area or days, and out-of-range brine readings.
- `TypeError` is thrown when a pan name is not recognised (case-sensitive match required).
- Errors carry the messages defined in the implementation: "bad date", "bad count", "bad area", "bad days", "bad reading".

## Test cases

1. `firstRake("reservoir","2027-06-10")` returns "2027-06-14".
2. `firstRake("crystalliser","2027-06-10")` returns "2027-06-12".
3. `firstRake("evaporator","2027-06-10")` returns "2027-06-13".
4. `firstRake("reservoir","2028-02-27")` returns "2028-03-02".
5. `firstRake("crystalliser","2027-12-30")` returns "2028-01-01".
6. `firstRake("Reservoir","2027-06-10")` throws `TypeError: no such pan`.
7. `firstRake("constructor",2027-06-10)` throws `TypeError: no such pan`.
8. `firstRake("evaporator","2027-06-31")` throws `RangeError: bad date`.
9. `firstRake("evaporator","2027-6-10")` throws `RangeError: bad date`.
10. `firstRake("evaporator",20270610)` throws `RangeError: bad date`.
11. `rakeDates("reservoir","2027-06-10",3)` returns `["2027-06-14","2027-06-19","2027-06-24"]`.
12. `rakeDates("crystalliser","2027-06-10",4)` returns `["2027-06-12","2027-06-14","2027-06-16","2027-06-18"]`.
13. `rakeDates("evaporator","2028-02-26",3)` returns `["2028-03-01","2028-03-04","2028-03-07"]`.
14. `rakeDates("reservoir","2027-06-10",0)` throws `RangeError: bad count`.
15. `rakeDates("reservoir","2027-06-10",13)` throws `RangeError: bad count`.
16. `rakeDates("reservoir","2027-06-10",2.5)` throws `RangeError: bad count`.
17. `harvestKg("reservoir",100,10)` returns 3000.
18. `harvestKg("crystalliser",250,4)` returns 8000.
19. `harvestKg("evaporator",40,0)` returns 0.
20. `harvestKg("reservoir",0,10)` throws `RangeError: bad area`.
21. `harvestKg("reservoir",100,-1)` throws `RangeError: bad days`.
22. `harvestKg("evaporator",1.5,10)` throws `RangeError: bad area`.
23. `brineBand(0)` throws `RangeError: bad reading`.
24. `brineBand(35)` throws `RangeError: bad reading`.
25. `brineBand(35.01)` returns "seawater".
26. `brineBand(120)` returns "weak".
27. `brineBand(250)` returns "strong".
28. `brineBand(250.5)` returns "saturated".
29. `brineBand(-1)` throws `RangeError: bad reading`.
30. `brineBand("40")` throws `RangeError: bad reading`.
31. `brineBand(NaN)` throws `RangeError: bad reading`.

# open question
The specification marks the inherited rates (fillDays, rakeGap, kgPerM2Day) as known constants per pan type but does not define their real-world meaning; an open question remains as to whether these rates map to documented production figures.