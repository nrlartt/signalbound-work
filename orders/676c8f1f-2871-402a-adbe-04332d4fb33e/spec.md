# Specification

## Interfaces
- morse(text): accepts a string and returns a string of Morse code with letters separated by spaces and words separated by " / ".
- transmitSeconds(text): accepts a string and returns a number of seconds rounded to one decimal place.
- wordCharge(n): accepts a number and returns a number representing the charge in pence.
- delivery(miles): accepts a number and returns an object with zone and fee properties.
- serial(office, n): accepts a string and a number and returns a serial code string.

## Data model
- Valid text for morse and transmitSeconds is a non-empty string of up to 40 characters containing only uppercase letters A-Z, digits 0-9, and single spaces between words, with no leading or trailing spaces and no consecutive spaces.
- Valid word count for wordCharge is an integer from 1 to 200 inclusive.
- Valid distance for delivery is an integer from 0 to 50 inclusive.
- Valid office for serial is one of the configured office keys, matched exactly including case.
- Valid serial number for serial is an integer from 1 to 9999 inclusive.
- Delivery zones are town, near, far, and post.
- Delivery fee is a number or null.
- Serial output is an office letter followed by a zero-padded four-digit number.

## Requirements
1. morse shall translate each character of valid text using the fixed letter-to-symbol mapping, join symbols within a word with spaces, and join words with " / ".
2. morse shall reject any text that is not a string, contains lowercase letters, contains punctuation, contains consecutive spaces, has leading or trailing spaces, is empty, or exceeds 40 characters.
3. transmitSeconds shall count one unit per dot, three units per dash, one unit per gap between symbols within a character, three units per gap between characters within a word, and seven units per gap between words, then multiply by 0.06 and round to one decimal place.
4. transmitSeconds shall reject invalid text using the same validation as morse.
5. wordCharge shall return 60 for 1 to 12 words, and 60 plus 4 times the number of words above 12 for 13 to 200 words.
6. wordCharge shall reject non-integers, values below 1, values above 200, and non-numbers.
7. delivery shall return town with fee 0 for 0 to 1 miles, near with fee 30 for 2 to 5 miles, far with fee 90 for 6 to 15 miles, and post with fee null for 16 to 50 miles.
8. delivery shall reject non-integers, negative values, values above 50, and non-numbers.
9. serial shall return the office letter for a valid office key concatenated with the number zero-padded to four digits.
10. serial shall reject office keys that are not strings or are not exact own keys of the office configuration, including keys that exist only on Object.prototype.
11. serial shall reject numbers below 1, above 9999, non-integers, and non-numbers.

## Formats
- Morse code output uses dots, dashes, single spaces between symbols, and " / " between words.
- Transmit time output is a decimal number with one digit after the decimal point.
- Charge output is a whole number.
- Delivery output is an object with a string zone and a fee that is either a number or null.
- Serial output is one uppercase letter followed by exactly four digits.

## Errors
- Invalid text for morse or transmitSeconds throws an error with message "text?".
- Invalid word count for wordCharge throws an error with message "words?".
- Invalid distance for delivery throws an error with message "miles?".
- Invalid office for serial throws an error with message "office?".
- Invalid serial number for serial throws an error with message "n?".

## Test cases
- morse("SOS") returns "... / --- / ...".
- morse("HI MUM") returns ".... .. / -- ..- --".
- morse("E") returns ".".
- morse("A1") returns ".- .----".
- morse("sos") throws "text?".
- morse("HI  MUM") throws "text?".
- morse(" HI") throws "text?".
- morse("HELLO!") throws "text?".
- morse("") throws "text?".
- transmitSeconds("E") returns 0.1.
- transmitSeconds("T") returns 0.2.
- transmitSeconds("SOS") returns 1.6.
- transmitSeconds("HI MUM") returns 1.8.
- transmitSeconds("0") returns 1.8.
- transmitSeconds("E E") returns 0.9.
- transmitSeconds("hi") throws "text?".
- wordCharge(1) returns 60.
- wordCharge(12) returns 60.
- wordCharge(13) returns 64.
- wordCharge(40) returns 112.
- wordCharge(200) returns 740.
- wordCharge(0) throws "words?".
- wordCharge(201) throws "words?".
- wordCharge("12") throws "words?".
- delivery(0) returns { zone: "town", fee: 0 }.
- delivery(1) returns { zone: "town", fee: 0 }.
- delivery(2) returns { zone: "near", fee: 30 }.
- delivery(5) returns { zone: "near", fee: 30 }.
- delivery(6) returns { zone: "far", fee: 90 }.
- delivery(15) returns { zone: "far", fee: 90 }.
- delivery(16) returns { zone: "post", fee: null }.
- delivery(50) returns { zone: "post", fee: null }.
- delivery(51) throws "miles?".
- delivery(1.5) throws "miles?".
- serial("london",7) returns "L0007".
- serial("york",9999) returns "Y9999".
- serial("leeds",120) returns "D0120".
- serial("London",7) throws "office?".
- serial("valueOf",7) throws "office?".
- serial("york",0) throws "n?".
- serial("york",10000) throws "n?".