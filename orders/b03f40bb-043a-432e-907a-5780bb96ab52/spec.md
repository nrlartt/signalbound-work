# Specification

## Interfaces

The package exposes a function that accepts a brine volume in liters and a list of pond descriptions. It returns an object containing an ordered list of transfer steps and a remaining brine volume. The function must not mutate the caller's input array or pond objects.

## Data model

A pond description includes a name, a numeric stage, a capacity in liters, a current volume in liters, an evaporation fraction, and a draining flag. A transfer step includes the pond name, moved liters, and liters remaining after evaporation. The result includes the ordered steps and leftover liters.

## Requirements

- Process ponds in ascending numeric stage order.
- Do not mutate the caller's pond array or pond objects.
- Skip any pond whose draining value is exactly true.
- Compute free volume as capacityLiters minus currentLiters.
- Clamp free volume so it is never negative.
- Reject negative brineLiters.
- Reject negative capacityLiters, currentLiters, and stage values where applicable.
- Reject evapFraction values outside the inclusive range from 0 to exclusive 1.
- For each eligible pond, move the lesser of remaining brine and free volume.
- Compute afterEvapLiters as moved liters multiplied by one minus evapFraction.
- Subtract moved liters, not after-evaporation liters, from remaining brine.
- Stop processing when no brine remains to move.
- Return all transfer steps in stage order, including zero-movement steps only if required by the implementation's chosen contract; the expected tests should define this behavior.

## Formats

Inputs are JavaScript numbers representing liters, stages, and fractions. Pond lists are arrays of plain objects. Outputs are plain objects with numeric fields and an array of step objects. No external file formats are involved.

## Errors

Invalid inputs must be rejected with a clear error. Negative numeric inputs and evapFraction outside [0, 1) are invalid. Malformed pond entries and non-array pond collections should be rejected or otherwise handled consistently according to the implementation's documented contract.

## Test cases

- Processing does not mutate the original pond array order.
- Ponds are processed by ascending stage.
- Draining ponds are skipped.
- Free volume uses capacity minus current volume.
- Free volume is never negative.
- Negative brineLiters is rejected.
- evapFraction below 0 or equal to 1 is rejected.
- afterEvapLiters equals moved liters times one minus evapFraction.
- remaining brine decreases by moved liters.
- leftoverLiters is correct after all ponds are processed.
- Empty pond list returns no steps and unchanged brine volume.
