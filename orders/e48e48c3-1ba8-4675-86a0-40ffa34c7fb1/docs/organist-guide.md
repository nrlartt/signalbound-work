# Organist guide

## Note encoding

Each byte in a tune is one note. Values 0 through 87 are piano keys. Value 255 is a rest. Any other value is invalid and causes BadNote.

Worked example: to encode a short phrase of middle C, a rest and the next key up, use bytes 60, 255, 61. With ethers v6, build the bytes as ethers.getBytes([60, 255, 61]) or pass ethers.hexlify(ethers.getBytes([60, 255, 61])) to the contract.

## Checking a transposition before playing

Call transposed(id, shift) to hear what a tune sounds like moved by shift semitones. Every non-rest note is moved by shift; rests stay at 255. If any moved note leaves the range 0-87, the call reverts with OutOfKeys. Check this before playing so no note falls off the keyboard.

## What BadNote's index means

BadNote reports the index of the invalid byte inside the notes array, together with the bad value. Use that index to find and fix the offending byte.

## When to retire a tune

Retire a tune with retireTune when it should no longer be revised or played. A retired tune cannot be revised; reviseTune reverts with Retired. Only the organist may retire a tune.