# Specification

## Interfaces
- abvFromBrix takes one whole-number input and returns a number, or throws an error.
- juiceLitres takes a whole-number kilogram amount and a variety name, and returns a whole number of litres, or throws an error.
- bottles takes a whole-number litre amount and a bottle size, and returns an object with full bottle count and leftover millilitres, or throws an error.
- caskLabel takes a year and a cask number, and returns a label string, or throws an error.
- pickerPay takes a whole-number crate count and returns a whole-number pay amount, or throws an error.

## Data model
- Yield is a fixed mapping from variety name to a percentage value used to convert kilograms of fruit into litres of juice.
- Bottle size is one of a fixed set of millilitre capacities.
- Check character is one character drawn from a fixed eight-character string by a modular index.
- Pay is calculated in three bands: the first twenty crates at one rate, the next thirty crates at a higher rate, and any crates beyond fifty at the highest rate.

## Requirements
1. abvFromBrix accepts only integers from 8 through 20 inclusive; any other input throws an error.
2. abvFromBrix returns the input multiplied by 55, rounded to the nearest whole number, then divided by 100.
3. juiceLitres accepts only integers from 1 through 2000 inclusive for kilograms; any other input throws an error.
4. juiceLitres accepts only a variety name that is an own key of the yield mapping; any other string throws an error.
5. juiceLitres returns the kilogram amount multiplied by the variety yield percentage, divided by 100, rounded down to a whole number.
6. bottles accepts only integers from 0 through 5000 inclusive for litres; any other input throws an error.
7. bottles accepts only a bottle size that is exactly one of the fixed millilitre capacities; any other value, including a string that looks like a number, throws an error.
8. bottles converts litres to millilitres, returns the whole number of full bottles and the remaining millilitres less than one bottle.
9. caskLabel accepts only years from 2000 through 2099 inclusive; any other input throws an error.
10. caskLabel accepts only cask numbers from 1 through 64 inclusive; any other input throws an error.
11. caskLabel returns a label formed from a fixed prefix, the last two digits of the year, a dash, the cask number padded to two digits, and one check character.
12. The check character is selected from a fixed eight-character string using the sum of year and cask modulo 8.
13. pickerPay accepts only integers from 0 through 200 inclusive; any other input throws an error.
14. pickerPay calculates pay for the first twenty crates at the lowest rate, crates 21 through 50 at the middle rate, and crates above 50 at the highest rate.

## Formats
- abvFromBrix output is a plain number that may have one or two decimal places.
- juiceLitres output is a whole number.
- bottles output is an object with two whole-number fields: full and leftoverMl.
- caskLabel output is a string beginning with fixed letters, two year digits, a dash, two cask digits, and one letter.
- pickerPay output is a whole number.
- Error messages are short fixed strings naming the invalid argument.

## Errors
- abvFromBrix throws when the input is not an integer from 8 through 20 inclusive.
- juiceLitres throws when kilograms is not an integer from 1 through 2000 inclusive, or when the variety is not an own key of the yield mapping.
- bottles throws when litres is not an integer from 0 through 5000 inclusive, or when size is not one of the fixed capacities.
- caskLabel throws when year is not an integer from 2000 through 2099 inclusive, or when cask is not an integer from 1 through 64 inclusive.
- pickerPay throws when crates is not an integer from 0 through 200 inclusive.

## Test cases
- abvFromBrix with 8 returns 4.4.
- abvFromBrix with 12 returns 6.6.
- abvFromBrix with 13 returns 7.15.
- abvFromBrix with 20 returns 11.
- abvFromBrix with 7 throws.
- abvFromBrix with 21 throws.
- abvFromBrix with 12.5 throws.
- juiceLitres with 100 and sharp returns 70.
- juiceLitres with 3 and sweet returns 1.
- juiceLitres with 7 and bittersweet returns 4.
- juiceLitres with 2000 and sharp returns 1400.
- juiceLitres with 0 and sharp throws.
- juiceLitres with 10 and Sharp throws.
- juiceLitres with 10 and toString throws.
- juiceLitres with 10 and crab throws.
- bottles with 1 and 330 returns 3 full and 10 leftover millilitres.
- bottles with 1 and 750 returns 1 full and 250 leftover millilitres.
- bottles with 3 and 500 returns 6 full and 0 leftover millilitres.
- bottles with 0 and 330 returns 0 full and 0 leftover millilitres.
- bottles with 10 and 750 returns 13 full and 250 leftover millilitres.
- bottles with 5001 and 330 throws.
- bottles with 1 and 700 throws.
- bottles with 1 and "330" throws.
- caskLabel with 2026 and 7 returns HC26-07B.
- caskLabel with 2000 and 1 returns HC00-01A.
- caskLabel with 2099 and 64 returns HC99-64H.
- caskLabel with 2031 and 12 returns HC31-12C.
- caskLabel with 1999 and 5 throws.
- caskLabel with 2026 and 65 throws.
- caskLabel with 2026 and 0 throws.
- pickerPay with 0 returns 0.
- pickerPay with 20 returns 2400.
- pickerPay with 21 returns 2550.
- pickerPay with 50 returns 6900.
- pickerPay with 51 returns 7080.
- pickerPay with 200 returns 34500.
- pickerPay with 201 throws.
- pickerPay with -1 throws.
- pickerPay with "5" throws.