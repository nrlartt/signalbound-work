# Findings

## Source review

OBSERVATION: The supplied source defines four choir parts with MIDI ranges: bass 40 to 64, tenor 48 to 69, alto 53 to 74, soprano 60 to 81 (source: supplied source, PARTS array).

OBSERVATION: noteToMidi accepts strings matching exactly one uppercase letter A-G, an optional single sharp, and one digit (source: supplied source, noteToMidi regex /^([A-G])(#?)(\d)$/).

OBSERVATION: noteToMidi computes MIDI as (digit + 1) * 12 plus the chromatic index of the letter plus optional sharp (source: supplied source, noteToMidi return statement).

OBSERVATION: midiToNote accepts only integers from 12 to 119 inclusive and returns NAMES[n % 12] plus (floor(n / 12) - 1) (source: supplied source, midiToNote guard and return).

OBSERVATION: fits converts both note names to MIDI, throws if low is greater than high, then returns parts whose low is at least the low note and whose high is at most the high note (source: supplied source, fits body).

OBSERVATION: transpose requires an integer semitone shift with absolute value at most 12, adds it to the note's MIDI value, and converts back to a note name (source: supplied source, transpose body).

## Probe results derived from the source

OBSERVATION: noteToMidi("C4") returns 60 (source: supplied source, noteToMidi arithmetic applied to C4).

OBSERVATION: noteToMidi("A4") returns 69 (source: supplied source, noteToMidi arithmetic applied to A4).

OBSERVATION: noteToMidi("E2") returns 40 (source: supplied source, noteToMidi arithmetic applied to E2).

OBSERVATION: noteToMidi("B#3") returns 48 (source: supplied source, noteToMidi arithmetic applied to B#3).

OBSERVATION: noteToMidi("c4") throws "bad note" because the leading letter is lowercase (source: supplied source, noteToMidi regex and throw).

OBSERVATION: noteToMidi("Db4") throws "bad note" because flat is not in the accepted alphabet (source: supplied source, noteToMidi regex and NAMES lookup).

OBSERVATION: noteToMidi("C10") returns 132 (source: supplied source, noteToMidi arithmetic applied to C10).

OBSERVATION: noteToMidi("E#4") returns 65 (source: supplied source, noteToMidi arithmetic applied to E#4).

OBSERVATION: midiToNote(60) returns "C4" (source: supplied source, midiToNote formatting applied to 60).

OBSERVATION: midiToNote(61) returns "C#4" (source: supplied source, midiToNote formatting applied to 61).

OBSERVATION: midiToNote(12) returns "C0" (source: supplied source, midiToNote formatting applied to 12).

OBSERVATION: midiToNote(11) throws "out of range" because 11 is below the accepted minimum (source: supplied source, midiToNote guard).

OBSERVATION: midiToNote(120) throws "out of range" because 120 is above the accepted maximum (source: supplied source, midiToNote guard).

OBSERVATION: midiToNote(60.5) throws "out of range" because the input is not an integer (source: supplied source, midiToNote guard).

OBSERVATION: fits("E2","E4") returns ["bass"] because E2 is 40 and E4 is 64, matching bass exactly (source: supplied source, fits filtering applied to 40 and 64).

OBSERVATION: fits("C3","A5") returns [] because C3 is 48 and A5 is 93, and no part has high at least 93 (source: supplied source, fits filtering applied to 48 and 93).

OBSERVATION: fits("C4","A5") returns ["soprano"] because C4 is 60 and A5 is 93, and only soprano has low at most 60 and high at least 93 (source: supplied source, fits filtering applied to 60 and 93).

OBSERVATION: fits("D3","C4") returns ["bass","tenor","alto","soprano"] because D3 is 50 and C4 is 60, and every part's low is at most 50 while every part's high is at least 60 (source: supplied source, fits filtering applied to 50 and 60).

OBSERVATION: fits("E2","A5") returns [] because E2 is 40 and A5 is 93, and no part covers up to 93 (source: supplied source, fits filtering applied to 40 and 93).

OBSERVATION: fits("C5","C4") throws "inverted range" because C5 is 72 and C4 is 60 (source: supplied source, fits inversion guard).

OBSERVATION: transpose("B3", 1) returns "C4" because B3 is 47 and 48 formats as C4 (source: supplied source, transpose applied to B3 with shift 1).

OBSERVATION: transpose("C4", -1) returns "B3" because 60 minus 1 is 59, which formats as B3 (source: supplied source, transpose applied to C4 with shift -1).

OBSERVATION: transpose("A4", 12) returns "A5" because 69 plus 12 is 81, which formats as A5 (source: supplied source, transpose applied to A4 with shift 12).

OBSERVATION: transpose("C4", 13) throws "bad shift" because 13 exceeds the allowed maximum of 12 (source: supplied source, transpose guard).

OBSERVATION: transpose("C0", -1) throws "out of range" because C0 is 12 and 12 minus 1 is 11, which midiToNote rejects (source: supplied source, transpose applied to C0 with shift -1).

OBSERVATION: transpose("C4", 1.5) throws "bad shift" because 1.5 is not an integer (source: supplied source, transpose guard).

## Explanations derived from the source

INFERENCE: fits("C4","A5") returns only soprano because C4 is 60 and A5 is 93; bass tops at 64, tenor at 69, and alto at 74, so none of those reaches 93, while soprano spans 60 to 81 and its low of 60 is at most 60 (source: supplied source, PARTS ranges and fits condition).

INFERENCE: Flats are rejected because noteToMidi's regex accepts only an optional sharp after the letter, and NAMES contains no flat spellings, so any input containing b fails the match or the lookup (source: supplied source, noteToMidi regex and NAMES array).

INFERENCE: The octave numbering convention is MIDI standard: octave digit d maps to MIDI octave d, with C4 at MIDI 60 and C0 at MIDI 12 (source: supplied source, noteToMidi and midiToNote arithmetic).

## Open questions

UNKNOWN: The actual runtime return values and error messages could not be observed because the code was not executed (source: no execution environment or executed output was available; only the supplied source text was reviewed).

UNKNOWN: It is not established whether the surrounding module system treats the named exports as the only public interface (source: supplied source text shows export statements but no import context or package metadata).

UNKNOWN: It is not established whether note names beyond MIDI 119 are meaningful in the choir's domain, because midiToNote rejects them while noteToMidi can produce them (source: supplied source, differing range guards in noteToMidi and midiToNote).