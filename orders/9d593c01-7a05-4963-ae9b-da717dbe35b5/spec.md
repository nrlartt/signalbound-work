# Specification

## Interfaces
- `plungeMinutes(tempC: number): number`
  - Returns the plunge duration in minutes for a given temperature in Celsius.
  - Throws Error "temp?" if tempC is not an integer in the range 4..20.
  - Result is Math.max(1, Math.floor((tempC - 2) / 3)).
- `entryPrice(day: string, hour: number): number`
  - Returns the entry price in cents.
  - Throws Error "day?" if day is not found in the day list.
  - Throws Error "hour?" if hour is not an integer in the range 7..21.
  - Day index >= 5 (Sat, Sun) base price is 1200; otherwise 900.
  - If hour < 10, subtract 200 from the base.
- `lockerFor(ticket: number): string`
  - Returns a locker identifier composed of a bank letter and a three-digit number.
  - Throws Error "ticket?" if ticket is not an integer in the range 1..9999.
  - Computes n = ((ticket * 37) % 120) + 1, then returns BANKS[Math.floor((n - 1) / 30)] + String(n).padStart(3, "0").
- `steamSlot(minutes: number): string`
  - Returns "airing" if minutes is not an integer in the range 0..839 or if minutes % 30 >= 25.
  - Otherwise returns "S" + (Math.floor(minutes / 30) + 1).
- `mixTemp(hotL: number, hotC: number, coldL: number, coldC: number): number`
  - Returns the mixed temperature rounded to one decimal place.
  - Throws Error "litres?" if hotL or coldL is not an integer in the range 0..500.
  - Throws Error "empty?" if hotL + coldL === 0.
  - Throws Error "temp?" if hotC or coldC is not an integer in the range 0..60.
  - Result is Math.round(((hotL * hotC + coldL * coldC) / (hotL + coldL)) * 10) / 10.

## Data model
- Temperatures are integers in Celsius within documented ranges.
- Prices are integer values in cents.
- Locker identifiers are strings matching the pattern /[A-D]\d{3}/.
- Steam slot identifiers are either the literal "airing" or strings matching /S\d+/.
- Mixed temperature results are floating-point numbers with one decimal place.

## Requirements
- plungeMinutes accepts integer temperatures 4..20 and returns a minimum of 1 minute.
- entryPrice validates that the day is a known day name and the hour is an integer 7..21; pricing varies by day group and early/late hour.
- lockerFor validates ticket integer 1..9999 and computes a deterministic locker assignment using modular arithmetic and bank letter selection.
- steamSlot validates minutes integer 0..839 and returns "airing" for out-of-range or high-minute slots; otherwise returns an S-prefixed slot number.
- mixTemp validates litres within 0..500, non-zero total volume, and temperature integers within 0..60; computes a weighted average rounded to one decimal.

## Formats
- Locker identifier: a single uppercase letter A..D followed by exactly three digits (e.g., A001, B083).
- Steam slot: either the literal word "airing" or the form "S" followed by a positive integer.
- Mixed temperature: a number rounded to one decimal place (e.g., 21.9, 25.9).
- Entry price: integer number of cents.

## Errors
- "temp?" – thrown by plungeMinutes when tempC is not an integer in 4..20.
- "day?" – thrown by entryPrice when day is not a recognised day name.
- "hour?" – thrown by entryPrice when hour is not an integer in 7..21.
- "ticket?" – thrown by lockerWhen ticket is not an integer in 1..9999.
- "airing" – returned by steamSlot when minutes % 30 >= 25 or minutes is outside 0..839.
- "litres?" – thrown by mixTemp when hotL or coldL is outside 0..500.
- "empty?" – thrown by mixTemp when hotL + coldL === 0.
- "temp?" – thrown by mixTemp when hotC or coldC is outside 0..60.

## Test cases
- plungeMinutes(4) → 1
- plungeMinutes(7) → 2
- plungeMinutes(20) → 6
- plungeMinutes(21) → should throw "temp?"
- entryPrice("Mon",7) → 700
- entryPrice("Fri",9) → 1000
- entryPrice("Sat",9) → 1200
- entryPrice("Sat",22) → should throw "hour?"
- entryPrice("Wed","12") → should throw "day?"
- lockerFor(1) → A001
- lockerFor(120) → A001
- lockerFor(83) → B083
- lockerFor(9999) → D9999
- lockerFor(0) → should throw "ticket?"
- steamSlot(0) → airing
- steamSlot(25) → S1
- steamSlot(30) → S2
- steamSlot(839) → airing
- steamSlot(840) → should throw "minutes?"
- mixTemp(100,40,100,10) → 21.9
- mixTemp(30,45,70,12) → 21.9
- mixTemp(1,60,2,0) → 1.5
- mixTemp(10,61,10,12) → 11.1
- mixTemp(0,40,50,12) → should throw "empty?"
- mixTemp(501,40,1,12) → should throw "litres?"
- mixTemp(10,40,10,12) → 25.9