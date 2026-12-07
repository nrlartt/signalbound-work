# Skerrow Point keeper's helper behaviour specification

## Interfaces

lightOn(pattern, t): takes a light pattern string and a non-negative whole-number time, returns whether the light is on at that time.
watchFor(stamp): takes a UTC timestamp string, returns the keeper on duty and that keeper's watch window.
oilDays(litres, nightHours): takes a whole number of litres and a whole number of night hours, returns how many nights the oil lasts.
fogSignal(visibility): takes a whole number of metres of visibility, returns the fog signal timing.
logRef(kind, year, seq): takes a log kind, a year and a sequence number, returns a log reference string.

## Data model

Keeper rotation: ANNA, BRAM, CORA repeat in that order.
Watch windows: 00-04, 04-08, 08-12, 12-16, 16-20, 20-24 hours UTC.
Log kind codes: lamp maps to L, fog maps to F, oil maps to O, visit maps to V.
Log reference format: SKP, kind code, four-digit year, hyphen, three-digit zero-padded sequence.

## Requirements

lightOn accepts patterns beginning with Fl or Oc, one digit for the group count, a space, one or two digits for the period in seconds, and a trailing s.
lightOn rejects any pattern that does not match that shape before checking numeric limits.
lightOn rejects group counts below one.
lightOn rejects periods below twice the group count.
lightOn rejects time values that are not whole numbers or are negative.
For Fl patterns the light is on when the time within the period is below twice the group count and even; otherwise it is off.
For Oc patterns the light is off when the time within the period is below twice the group count and even; otherwise it is on.
watchFor accepts only timestamps matching four digits, hyphen, two digits, hyphen, two digits, T, two digits, colon, two digits, Z.
watchFor rejects timestamps that fail that shape or that do not represent a real calendar date and time.
watchFor computes the day number from the timestamp, adds six times the day number to the watch index, takes the remainder modulo three, and selects the keeper at that position.
watchFor reports the watch window as the watch index times four through that plus four, zero-padded to two digits.
oilDays accepts litres from zero to five thousand inclusive and night hours from six to sixteen inclusive, both whole numbers.
oilDays returns the floor of ten times litres divided by eight times night hours.
fogSignal accepts whole numbers from zero upward.
fogSignal returns 30s for visibility below one thousand metres, 60s for visibility below two thousand metres, and off otherwise.
logRef accepts only the four log kinds lamp, fog, oil and visit.
logRef accepts years from 2000 to 2099 inclusive and sequence numbers from 1 to 999 inclusive.
logRef returns SKP followed by the kind code, the year, a hyphen and the sequence zero-padded to three digits.

## Formats

Pattern: Fl or Oc, open parenthesis, one digit, close parenthesis, space, one or two digits, s.
Timestamp: YYYY-MM-DDTHH:MMZ in UTC.
Log reference: SKP-L/F/O/VYYYY-NNN.

## Errors

lightOn throws pattern? for invalid pattern strings, groups? for group counts below one, period? for periods below twice the group count, and t? for invalid times.
watchFor throws stamp? for invalid or impossible timestamps.
oilDays throws litres? for litres outside zero to five thousand or non-whole values, and hours? for night hours outside six to sixteen or non-whole values.
fogSignal throws visibility? for negative or non-whole visibility.
logRef throws kind? for unknown log kinds, year? for years outside 2000 to 2099, and seq? for sequence numbers outside 1 to 999.

## Test cases

lightOn Fl(3) 10s at t 0, 1 and 4 returns true; at t 5, 6 and 14 returns false; at t 10 returns true.
lightOn Oc(2) 6s at t 0 and 1 returns false; at t 2 and 4 returns true.
lightOn Oc(1) 2s at t 3 returns true.
lightOn Fl(0) 10s throws groups?; Fl(4) 7s throws period?; Fl(4) 8s at t 6 returns true.
lightOn Fl(3) 10s at t 2.5 and -1 throws t?; fl(3) 10s throws pattern?; Fl(3) 100s throws period?; Fl(12) 30s throws pattern?.
watchFor 2027-01-01T00:00Z and 2027-01-01T03:59Z return ANNA 00-04; 2027-01-01T04:00Z returns BRAM 04-08; 2027-01-01T23:30Z returns CORA 20-24; 2027-01-02T00:00Z returns CORA 00-04; 2028-02-29T12:00Z returns ANNA 12-16.
watchFor 2027-02-29T12:00Z, 2027-01-01T24:00Z, 2027-01-01 00:00Z and undefined throw stamp?.
oilDays 100 litres over 12 hours returns 10; 0 over 8 returns 0; 5000 over 16 returns 390; 5000 over 6 returns 1041; 96 over 12 returns 9; 95 over 12 returns 9.
oilDays 5001 litres throws litres?; 100 litres over 5 or 17 hours throws hours?; 100.5 litres or the string "100" throws litres?.
fogSignal 0 and 999 return 30s; 1000 and 1999 return 60s; 2000 returns off.
fogSignal -1, 1500.5 and "500" throw visibility?.
logRef lamp 2027 seq 7 returns SKP-L2027-007; visit 2099 seq 999 returns SKP-V2099-999; oil 2000 seq 1 returns SKP-O2000-001.
logRef fog 1999 throws year?; fog 2027 seq 0 or 1000 throws seq?; toString and Lamp throw kind?.