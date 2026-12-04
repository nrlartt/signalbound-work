# Specification

## Interfaces

weightBand(bird, grams): accepts a bird name string and a whole-number gram value; returns one of the strings low, fly, or high.

ration(bird, grams): accepts a bird name string and a whole-number gram value; returns a whole number of grams.

nextDisplay(hhmm): accepts a time string in 24-hour form; returns either a slot time string or the string tomorrow 11:00.

castingDue(fedAt, hours): accepts a timestamp string and a whole number of hours; returns a timestamp string.

ringCode(bird, year, serial): accepts a bird name string, a year integer, and a serial integer; returns a ring code string.

## Data model

Birds are identified by lowercase names: kestrel, harris, barnowl, peregrine.

Each bird has a low flight-weight boundary, a high flight-weight boundary, and a ration percentage.

Flight bands are low below the low boundary, fly between the low and high boundaries inclusive, and high above the high boundary.

Ration is the rounded percentage of the weighed mass, reduced by one quarter when above the high boundary, and increased by ten grams when below the low boundary.

Display slots are fixed times of day; if the given time is at or before a slot, that slot is shown, otherwise the first slot of the next day is shown.

Casting due time is the fed-at timestamp plus the given hours, expressed to the minute in UTC with a Z suffix.

Ring code is the first two letters of the bird name in uppercase, followed by the year, a slash, and the serial zero-padded to four digits.

## Requirements

weightBand must reject a bird name that is not a recognised lowercase key with the message bird?.

weightBand must reject a gram value that is not an integer or is outside 50 to 2000 inclusive with the message weight?.

weightBand must return low when grams are below the bird's low boundary, fly when within the inclusive boundaries, and high when above the high boundary.

ration must reject invalid bird names with bird? and invalid gram values with weight?.

ration must return the rounded percentage of grams normally, three quarters of that rounded value rounded down when above the high boundary, and that value plus ten when below the low boundary.

nextDisplay must reject any input that is not exactly two digits, a colon, and two digits with valid hour 00 to 23 and minute 00 to 59 with the message time?.

nextDisplay must return the first slot whose minute count is greater than or equal to the given time's minute count, or tomorrow 11:00 when no later slot exists today.

castingDue must reject hours that are not an integer or are outside 6 to 36 inclusive with the message hours?.

castingDue must reject a fedAt value that is not exactly YYYY-MM-DDTHH:MM:Z with valid calendar date and time with the message stamp?.

castingDue must add the hours to the fedAt instant and return the result formatted as YYYY-MM-DDTHH:MMZ.

ringCode must reject an unrecognised bird name with bird?, a year outside 2000 to 2099 or non-integer with year?, and a serial outside 1 to 9999 or non-integer with serial?.

ringCode must return the two-letter uppercase bird prefix, the year, a slash, and the serial zero-padded to four digits.

## Formats

Time input is HH:MM with two-digit hour and minute.

Timestamp input is YYYY-MM-DDTHH:MM:Z.

Timestamp output is YYYY-MM-DDTHH:MMZ.

Ring code output is two uppercase letters, four digits, a slash, and four digits.

## Errors

bird? for an unrecognised bird name.

weight? for a gram value that is not an integer or is outside 50 to 2000 inclusive.

time? for a time string that does not match HH:MM with valid ranges.

stamp? for a timestamp that does not match YYYY-MM-DDTHH:MM:Z or represents an invalid calendar date.

hours? for an hours value that is not an integer or is outside 6 to 36 inclusive.

year? for a year that is not an integer or is outside 2000 to 2099 inclusive.

serial? for a serial that is not an integer or is outside 1 to 9999 inclusive.

## Test cases

weightBand kestrel 179 returns low.

weightBand kestrel 180 returns fly.

weightBand kestrel 200 returns fly.

weightBand kestrel 201 returns high.

weightBand harris 700 returns fly.

weightBand barnowl 315 returns fly.

weightBand peregrine 49 throws weight?.

weightBand peregrine 2001 throws weight?.

weightBand peregrine 580.5 throws weight?.

weightBand Kestrel 190 throws bird?.

weightBand hasOwnProperty 190 throws bird?.

ration kestrel 190 returns 23.

ration kestrel 170 returns 30.

ration kestrel 210 returns 15.

ration harris 650 returns 59.

ration harris 720 throws weight?.

ration barnowl 305 returns 31.

ration peregrine 555 throws weight?.

ration peregrine 610 throws weight?.

nextDisplay 09:15 returns 11:00.

nextDisplay 11:00 returns 11:00.

nextDisplay 11:01 returns 13:30.

nextDisplay 15:45 returns 15:45.

nextDisplay 15:46 returns tomorrow 11:00.

nextDisplay 23:59 returns tomorrow 11:00.

nextDisplay 24:00 throws time?.

nextDisplay 9:15 throws time?.

nextDisplay 12:60 throws time?.

nextDisplay 915 throws time?.

castingDue 2027-05-01T18:00Z 14 returns 2027-05-02T08:00Z.

castingDue 2027-12-31T20:30Z 6 returns 2028-01-01T02:30Z.

castingDue 2028-02-28T12:00Z 36 returns 2028-03-01T00:00Z.

castingDue 2027-02-28T12:00Z 36 returns 2027-03-01T00:00Z.

castingDue 2027-05-01T18:00Z 5 throws hours?.

castingDue 2027-05-01T18:00Z 37 throws hours?.

castingDue 2027-05-01T18:00Z 12.5 throws hours?.

castingDue 2027-04-31T18:00Z 12 throws stamp?.

castingDue 2027-05-01 18:00Z 12 throws stamp?.

castingDue undefined 12 throws stamp?.

ringCode kestrel 2026 7 returns KE2026/0007.

ringCode barnowl 2000 9999 returns BA2000/9999.

ringCode peregrine 2099 1 returns PE2099/0001.

ringCode harris 1999 5 throws year?.

ringCode harris 2026 0 throws serial?.

ringCode harris 2026 10000 throws serial?.

ringCode eagle 2026 5 throws bird?.