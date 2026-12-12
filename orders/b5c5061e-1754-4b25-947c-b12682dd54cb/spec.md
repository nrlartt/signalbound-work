# Specification

## Interfaces

The module exposes five functions: bell weight, alloy mix, cooling time, peal details, and tone code.

Bell weight takes a diameter in centimetres and returns a weight in kilograms.

Alloy mix takes a mass in kilograms and returns an object with copper and tin masses in kilograms.

Cooling time takes a mass in kilograms and returns a duration in hours.

Peal details takes a bell count and returns an object with the number of changes and the duration in minutes.

Tone code takes a note name and an octave number and returns a coded string.

## Data model

Bell weight input is a whole number of centimetres. Bell weight output is a whole number of kilograms.

Alloy mix input is a whole number of kilograms. Alloy mix output is an object with two numeric fields, copper and tin, each in kilograms and rounded to two decimal places.

Cooling time input is a whole number of kilograms. Cooling time output is a whole number of hours.

Peal details input is a whole bell count. Peal details output is an object with two whole-number fields, changes and minutes.

Tone code input is an uppercase note letter from C to B and a whole octave from 2 to 6. Tone code output is a string in the form note, octave, hyphen, digit.

## Requirements

Bell weight accepts diameters from 20 to 250 centimetres inclusive and rejects all other inputs.

Alloy mix accepts masses from 1 to 20000 kilograms inclusive and rejects all other inputs.

Cooling time accepts masses from 1 to 20000 kilograms inclusive and rejects all other inputs.

Peal details accepts bell counts from 3 to 8 inclusive and rejects all other inputs.

Tone code accepts notes C, D, E, F, G, A, B and octaves 2 to 6 inclusive, and rejects all other inputs.

Bell weight output is the rounded result of diameter cubed times six divided by ten thousand.

Alloy mix copper output is mass times seventy-eight divided by one hundred, rounded to two decimals. Tin output is mass minus copper, times one hundred, divided by one hundred, rounded to two decimals.

Cooling time output is twelve hours or the mass divided by twenty-five rounded up, whichever is greater.

Peal details changes output is the product of all whole numbers from two to the bell count inclusive. Peal details minutes output is changes times bell count divided by two hundred forty, rounded up.

Tone code output digit is the note position in the list C, D, E, F, G, A, B starting at zero, times seven plus the octave, modulo ten.

Rejected inputs produce an error message naming the invalid parameter: diameter, kg, bells, note, or octave.

## Formats

Bell weight input and output are numbers. Alloy mix input is a number and output is a JSON object with numeric fields copper and tin. Cooling time input and output are numbers. Peal details input is a number and output is a JSON object with numeric fields changes and minutes. Tone code inputs are a string and a number, and output is a string.

## Errors

Invalid bell weight input throws an error with message diameter?. Invalid alloy mix input throws an error with message kg?. Invalid cooling time input throws an error with message kg?. Invalid peal details input throws an error with message bells?. Invalid tone code note throws an error with message note?. Invalid tone code octave throws an error with message octave?.

## Test cases

Bell weight of 20 returns 5. Bell weight of 50 returns 75. Bell weight of 100 returns 600. Bell weight of 137 returns 1542. Bell weight of 250 returns 9375. Bell weight of 19 throws diameter?. Bell weight of 251 throws diameter?. Bell weight of 99.5 throws diameter?.

Alloy mix of 1 returns copper 0.78 and tin 0.22. Alloy mix of 100 returns copper 78 and tin 22. Alloy mix of 333 returns copper 259.74 and tin 73.26. Alloy mix of 20000 returns copper 15600 and tin 4400. Alloy mix of 0 throws kg?. Alloy mix of "100" throws kg?.

Cooling time of 1 returns 12. Cooling time of 300 returns 12. Cooling time of 301 returns 13. Cooling time of 325 returns 13. Cooling time of 20000 returns 800. Cooling time of 20001 throws kg?.

Peal details of 3 returns changes 6 and minutes 1. Peal details of 4 returns changes 24 and minutes 1. Peal details of 5 returns changes 120 and minutes 3. Peal details of 6 returns changes 720 and minutes 18. Peal details of 8 returns changes 40320 and minutes 1344. Peal details of 2 throws bells?. Peal details of 9 throws bells?. Peal details of 5.5 throws bells?.

Tone code of C and 2 returns C2-4. Tone code of A and 4 returns A4-9. Tone code of B and 6 returns B6-8. Tone code of G and 3 returns G3-4. Tone code of lowercase c and 4 throws note?. Tone code of H and 4 throws note?. Tone code of E and 1 throws octave?. Tone code of E and 7 throws octave?. Tone code of E and "4" throws octave?.