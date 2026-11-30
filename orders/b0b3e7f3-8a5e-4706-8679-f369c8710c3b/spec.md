# Specification

## Interfaces

The module exposes four functions: noteToMidi, midiToNote, fits, and transpose.

noteToMidi takes one note name string and returns a whole-number MIDI note number.

midiToNote takes one whole-number MIDI note number and returns one note name string.

fits takes two note name strings, a low note and a high note, and returns a list of choir part names.

transpose takes one note name string and one whole-number semitone shift and returns one note name string.

## Data model

Note names use one uppercase letter A through G, optionally followed by one sharp sign, followed by one digit 0 through 9.

MIDI note numbers are whole numbers. The helper computes C4 as 60, so octave digit d corresponds to MIDI octave d.

Choir parts are fixed named ranges: bass, tenor, alto, soprano. Each part has a low MIDI boundary and a high MIDI boundary. These are the choir's own placement rules.

## Requirements

1. noteToMidi accepts only note names matching the pattern uppercase letter A-G, optional sharp, single digit. Any other input, including lowercase letters, flats, multiple accidentals, or missing digits, is rejected.

2. noteToMidi maps C natural in octave 4 to MIDI 60. Each semitone step within the chromatic sequence C, C-sharp, D, D-sharp, E, F, F-sharp, G, G-sharp, A, A-sharp, B advances the MIDI number by one. Each octave step advances the MIDI number by twelve.

3. midiToNote accepts only whole numbers from 12 to 119 inclusive. All other inputs are rejected.

4. midiToNote formats MIDI 60 as C4. The letter is chosen by the remainder modulo twelve using the chromatic sequence above, and the digit is the whole-number division of the MIDI number by twelve, minus one.

5. fits converts both note names to MIDI numbers. If the low MIDI number is greater than the high MIDI number, the call is rejected. Otherwise it returns every choir part whose low boundary is less than or equal to the low MIDI number and whose high boundary is greater than or equal to the high MIDI number, in the fixed order bass, tenor, alto, soprano.

6. transpose rejects any semitone shift that is not a whole number or whose absolute value is greater than twelve. It converts the note name to MIDI, adds the shift, and converts the result back to a note name using the midiToNote rules. If the shifted MIDI number is outside 12 to 119, the call is rejected.

7. All rejected calls produce an error message; no partial result is returned for a rejected call.

## Formats

Input note name: one uppercase letter A-G, optional #, one digit 0-9. Examples: C4, B#3, E2.

Output MIDI number: whole number, no formatting constraints beyond being an integer.

Output note name: one uppercase letter A-G, optional #, one digit 0-9. Examples: C4, C#4, B3.

Part list output: a sequence of part names drawn from bass, tenor, alto, soprano, in that fixed order.

Error output: an error message string. The exact wording is not specified here beyond the requirement that an error is raised.

## Errors

noteToMidi rejects malformed note names.

midiToNote rejects non-integers and integers below 12 or above 119.

fits rejects an inverted range where the low note maps to a higher MIDI number than the high note.

transpose rejects non-integer shifts, shifts with absolute value greater than twelve, and shifts that move the resulting MIDI number outside 12 to 119.

## Test cases

noteToMidi of C4 returns 60.

noteToMidi of A4 returns 69.

noteToMidi of E2 returns 40.

noteToMidi of B#3 returns 48.

noteToMidi of c4 is rejected.

noteToMidi of Db4 is rejected.

noteToMidi of C10 returns 132.

noteToMidi of E#4 returns 65.

midiToNote of 60 returns C4.

midiToNote of 61 returns C#4.

midiToNote of 12 returns C0.

midiToNote of 11 is rejected.

midiToNote of 120 is rejected.

midiToNote of 60.5 is rejected.

fits of E2 and E4 returns bass only.

fits of C3 and A5 returns an empty list.

fits of C4 and A5 returns soprano only.

fits of D3 and C4 returns bass, tenor, alto, soprano.

fits of E2 and A5 returns an empty list.

fits of C5 and C4 is rejected.

transpose of B3 by 1 returns C4.

transpose of C4 by -1 returns B3.

transpose of A4 by 12 returns A5.

transpose of C4 by 13 is rejected.

transpose of C0 by -1 is rejected.

transpose of C4 by 1.5 is rejected.