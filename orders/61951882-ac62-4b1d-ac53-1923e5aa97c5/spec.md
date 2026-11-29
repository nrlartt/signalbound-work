# Specification

## Interfaces

The module exposes three functions.

limitingMag takes a scope name and a seeing value and returns a number.
visible takes a magnitude, a scope name and a seeing value and returns a boolean.
slotMinutes takes a time string and returns a number.

## Data model

Scope names are the fixed set binocular, refractor and dobsonian.
Base limiting magnitudes are 9 for binocular, 11 for refractor and 14 for dobsonian.
Seeing is an integer from 1 to 5 inclusive.
Magnitude is a finite number.
Time is a string in HH:MM form with two-digit hour and two-digit minute.

## Requirements

limitingMag must reject any scope name that is not exactly one of the three fixed scope names.
limitingMag must reject any seeing value that is not an integer from 1 to 5 inclusive.
limitingMag must compute the base magnitude for the scope minus (5 minus seeing) multiplied by 0.5.
visible must reject any magnitude that is not a number or is NaN.
visible must return true when the magnitude is less than or equal to the limiting magnitude for the given scope and seeing, and false otherwise.
visible must propagate any error thrown by limitingMag for invalid scope or seeing.
slotMinutes must reject any time string that is not exactly two digits, a colon, and two digits with hour 00 to 23 and minute 00 to 59.
slotMinutes must convert a valid time to minutes after midnight.
slotMinutes must add 1440 minutes to times before 12:00 and leave times from 12:00 onward unchanged.

## Formats

Scope names are lowercase strings: binocular, refractor, dobsonian.
Seeing is an integer.
Magnitude is a number.
Time strings use HH:MM with leading zeros.
Results are numbers; visible results are booleans.
Errors are thrown as Error objects with the messages unknown scope, bad seeing, bad magnitude and bad time.

## Errors

unknown scope is thrown for an unrecognised scope name.
bad seeing is thrown for a non-integer seeing or a seeing outside 1 to 5.
bad magnitude is thrown for a non-number magnitude or NaN.
bad time is thrown for a malformed or out-of-range time string.

## Test cases

limitingMag with binocular and seeing 5 returns 9.
limitingMag with refractor and seeing 1 returns 9.
limitingMag with dobsonian and seeing 3 returns 12.
limitingMag with Refractor throws unknown scope.
limitingMag with seeing 0 throws bad seeing.
limitingMag with seeing 2.5 throws bad seeing.
visible with magnitude 9, binocular, seeing 5 returns true.
visible with magnitude 9.1, binocular, seeing 5 returns false.
visible with magnitude -1.5, binocular, seeing 1 returns true.
visible with magnitude 12, dobsonian, seeing 1 returns false.
visible with magnitude "5" throws bad magnitude.
visible with magnitude NaN throws bad magnitude.
slotMinutes with 21:30 returns 1290.
slotMinutes with 00:15 returns 1455.
slotMinutes with 11:59 returns 1439.
slotMinutes with 12:00 returns 720.
slotMinutes with 23:59 returns 1439.
slotMinutes with 24:00 throws bad time.
slotMinutes with 9:30 throws bad time.
slotMinutes with 21:60 throws bad time.