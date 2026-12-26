# Specification

## Interfaces

- dewpointSpreadC(tempC, relHumidityPct) returns a number representing the temperature minus dew point in degrees Celsius, rounded to three decimal places.
- dailyFogYieldLiters(panels, windMs) returns a number representing total liters. panels defaults to an empty array and windMs defaults to 5.0.
- headLossMeters(lengthM, diameterM, velocityMs, frictionFactor) returns a number representing head loss in meters. frictionFactor defaults to 0.022.
- allocateTerraces(liters, quotas) returns an array of granted amounts. quotas defaults to [300, 200, 100].

## Data model

- A panel has areaM2 and a shade value used to compute shade efficiency.
- A terrace allocation result has one entry per quota, in quota order.

## Requirements

- dewpointSpreadC must use the Magnus gamma formula with addition of the logarithm of relative humidity divided by 100.
- dailyFogYieldLiters must iterate only valid panel indices.
- dailyFogYieldLiters must multiply each panel contribution by shade efficiency 4 * s * (1 - s), where s is the panel shade value.
- headLossMeters must implement Darcy-Weisbach as frictionFactor * (lengthM / diameterM) * (velocityMs squared / (2 * gravity)).
- allocateTerraces must subtract each granted amount from the remaining liters before processing the next quota.

## Formats

- Numeric inputs and outputs are decimal numbers.
- allocateTerraces returns an array of numbers.

## Errors

- Accessing a panel beyond the array bounds must not occur.
- Undefined panel access must not occur for a valid panels array.

## Test cases

- dewpointSpreadC with temperature 20 and relative humidity 50 should return a positive spread rather than a negative spread.
- dailyFogYieldLiters with an empty panels array should return 0.
- dailyFogYieldLiters with one valid panel should include only that panel in the total.
- headLossMeters with diameter 0.1 should use division by 0.1, not 0.01.
- allocateTerraces with 250 liters and quotas [300, 200, 100] should return [250, 0, 0].
- allocateTerraces with 400 liters and quotas [300, 200, 100] should return [300, 100, 0].
