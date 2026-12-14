# spec.md

## Interfaces
The module exposes five functions: bakersDozen(unitPence, qty), vat(netPence), pickupSlot(hour, minute), allergenCode(list) and orderRef(day, n). All arguments are positional. bakersDozen, vat, pickupSlot and orderRef take numbers; allergenCode takes an array. Each function returns a string or number as described below, or throws an Error with a short message.

## Data model
ALLERGENS is a fixed mapping from lowercase allergen names to single uppercase codes: gluten to G, milk to M, egg to E, nuts to N, sesame to S. No other data model is exposed.

## Requirements
1. bakersDozen accepts unitPence as an integer from 1 to 5000 inclusive and qty as an integer from 1 to 120 inclusive; any other input throws "price?" for unitPence or "qty?" for qty.
2. bakersDozen returns (qty minus the whole count of 13s in qty) multiplied by unitPence, so every 13th item is free.
3. vat accepts netPence as an integer from 0 to 1000000 inclusive; any other input throws "net?".
4. vat returns Math.round(netPence multiplied by 0.2).
5. pickupSlot accepts hour as an integer from 7 to 17 inclusive and minute as an integer from 0 to 59 inclusive; invalid hour throws "hour?" and invalid minute throws "minute?".
6. pickupSlot returns the hour zero-padded to two digits, a colon, then :00 when minute is below 30 and :30 when minute is 30 or above.
7. allergenCode accepts an array; a non-array throws "list?".
8. Each array entry must be a string that is an own key of ALLERGENS; otherwise the function throws "allergen?".
9. allergenCode returns the unique matched codes sorted alphabetically and joined with no separator, or "-" when the array is empty.
10. orderRef accepts day as an integer from 1 to 31 inclusive and n as an integer from 1 to 999 inclusive; invalid day throws "day?" and invalid n throws "n?".
11. orderRef returns QB-DD-NNN where DD is the day zero-padded to two digits and NNN is n zero-padded to three digits.

## Formats
Inputs are numbers or an array of strings. Outputs are numbers for bakersDozen and vat, and strings for pickupSlot, allergenCode and orderRef. Error messages are exactly "price?", "qty?", "net?", "hour?", "minute?", "list?", "allergen?", "day?" and "n?".

## Errors
Every function validates its arguments before computing a result and throws an Error with the message named in the requirements for the first invalid argument encountered. No partial results are returned for invalid input.

## Test cases
bakersDozen(100,1) equals 100; bakersDozen(100,12) equals 1200; bakersDozen(100,13) equals 1200; bakersDozen(250,26) equals 6000; bakersDozen(45,27) equals 1125; bakersDozen(5000,120) equals 550000; bakersDozen(0,5) throws "price?"; bakersDozen(100,121) throws "qty?"; bakersDozen(100,"12") throws "qty?".
vat(0) equals 0; vat(1) equals 0; vat(3) equals 1; vat(1000) equals 200; vat(1003) equals 201; vat(1000000) equals 200000; vat(-1) throws "net?"; vat(12.5) throws "net?".
pickupSlot(7,0) equals "07:00"; pickupSlot(9,29) equals "09:00"; pickupSlot(9,30) equals "09:30"; pickupSlot(17,59) equals "17:30"; pickupSlot(6,45) throws "hour?"; pickupSlot(18,0) throws "hour?"; pickupSlot(12,60) throws "minute?".
allergenCode([]) equals "-"; allergenCode(["milk","gluten"]) equals "GM"; allergenCode(["egg","egg","nuts"]) equals "EN"; allergenCode(["sesame","milk","gluten","nuts","egg"]) equals "EGMNS"; allergenCode(["Milk"]) throws "allergen?"; allergenCode(["constructor"]) throws "allergen?"; allergenCode("milk") throws "list?".
orderRef(3,7) equals "QB-03-007"; orderRef(31,999) equals "QB-31-999"; orderRef(14,120) equals "QB-14-120"; orderRef(0,1) throws "day?"; orderRef(32,1) throws "day?"; orderRef(5,1000) throws "n?".