# Bramblecote Weather Station behaviour specification

## Interfaces
- Beaufort conversion: accepts a wind speed in kilometres per hour and returns a Beaufort force number.
- Rain volume: accepts rainfall depth in tenths of a millimetre and collection area in square metres, and returns litres.
- Pressure trend: accepts current pressure and previous pressure in hectopascals and returns a trend description.
- Dew point: accepts temperature in degrees Celsius and relative humidity in percent and returns dew point in degrees Celsius.
- Station identifier: accepts a region code and a station number and returns a formatted station identifier.

## Data model
- Beaufort force is a whole number from 0 to 12.
- Rain volume is a number representing litres, produced by rounding the product of tenths of millimetre and square metres then dividing by ten.
- Pressure trend is one of: steady, rising, falling, rising fast, falling fast.
- Dew point is a number representing degrees Celsius, rounded to one decimal place.
- Station identifier is a string with prefix WX-, a single region letter, and a three-digit zero-padded station number.
- Region codes are lowercase strings: north maps to N, south to S, coast to C, hill to H.

## Requirements
1. Beaufort conversion accepts only an integer wind speed from 0 to 200 inclusive; any other input throws an error.
2. Beaufort conversion returns the count of thresholds in the fixed sequence 1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118 that are less than or equal to the wind speed.
3. Rain volume accepts only an integer rainfall depth from 0 to 5000 inclusive and an integer area from 1 to 10000 inclusive; any other input throws an error.
4. Rain volume returns the rounded product of rainfall depth and area divided by ten.
5. Pressure trend accepts only integer pressures from 900 to 1100 inclusive for both current and previous values; any other input throws an error.
6. Pressure trend returns steady when the absolute difference is 1 or less, rising when the difference is greater than 1 and less than 4, falling when the difference is less than -1 and greater than -4, rising fast when the difference is 4 or more, and falling fast when the difference is -4 or less.
7. Dew point accepts only an integer temperature from -30 to 50 inclusive and an integer relative humidity from 1 to 100 inclusive; any other input throws an error.
8. Dew point returns the result of subtracting one fifth of one hundred minus relative humidity from temperature, multiplying by ten, rounding, and dividing by ten.
9. Station identifier accepts only a string region that is an own key of the region map and an integer station number from 1 to 999 inclusive; any other input throws an error.
10. Station identifier returns WX- followed by the region letter and the station number padded to three digits with leading zeros.
11. Region lookup is case-sensitive and does not treat inherited object properties as valid regions.

## Formats
- Beaufort input: integer kilometres per hour.
- Beaufort output: integer force.
- Rain input: integer tenths of millimetre and integer square metres.
- Rain output: numeric litres.
- Pressure input: integer hectopascals.
- Pressure output: steady, rising, falling, rising fast or falling fast.
- Dew point input: integer degrees Celsius and integer percent humidity.
- Dew point output: numeric degrees Celsius to one decimal place.
- Station input: lowercase region string and integer station number.
- Station output: WX-region letter-three digit number.

## Errors
- Invalid Beaufort wind speed throws an error indicating kmh.
- Invalid rainfall depth throws an error indicating rain.
- Invalid area throws an error indicating area.
- Invalid pressure throws an error indicating hpa.
- Invalid temperature throws an error indicating temp.
- Invalid humidity throws an error indicating rh.
- Invalid region throws an error indicating region.
- Invalid station number throws an error indicating n.

## Test cases
- beaufort(0) equals 0.
- beaufort(1) equals 1.
- beaufort(5) equals 1.
- beaufort(6) equals 2.
- beaufort(61) equals 7.
- beaufort(62) equals 8.
- beaufort(117) equals 11.
- beaufort(118) equals 12.
- beaufort(200) equals 12.
- beaufort(201) throws.
- beaufort(12.5) throws.
- rainLitres(10,1) equals 1.
- rainLitres(25,3) equals 7.5.
- rainLitres(3,7) equals 2.1.
- rainLitres(0,50) equals 0.
- rainLitres(5000,10000) equals 500000.
- rainLitres(5001,1) throws.
- rainLitres(10,0) throws.
- rainLitres("10",1) throws.
- pressureTrend(1013,1013) equals steady.
- pressureTrend(1014,1013) equals steady.
- pressureTrend(1015,1013) equals rising.
- pressureTrend(1010,1013) equals falling.
- pressureTrend(1017,1013) equals rising fast.
- pressureTrend(1009,1013) equals falling fast.
- pressureTrend(899,1000) throws.
- pressureTrend(1000,1101) throws.
- dewPoint(20,100) equals 20.
- dewPoint(20,50) equals 10.
- dewPoint(-5,80) equals -9.
- dewPoint(13,67) equals 6.6.
- dewPoint(51,50) throws.
- dewPoint(20,0) throws.
- dewPoint(20,"50") throws.
- stationId("north",7) equals WX-N007.
- stationId("coast",999) equals WX-C999.
- stationId("hill",42) equals WX-H042.
- stationId("North",7) throws.
- stationId("toString",7) throws.
- stationId("south",0) throws.
- stationId("south",1000) throws.