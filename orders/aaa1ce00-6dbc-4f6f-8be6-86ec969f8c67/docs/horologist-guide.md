# Horologist Guide

This guide walks clockmakers through registering a serviced movement, certifying regulation after timing tests, and looking up serial records in CaliberLedger.

## Registering a piece

Use registerPiece to record a restored movement in the registry. You must provide the model name, the escapement type, and the jewel count.

The jewel count must be between 1 and 60 inclusive. A value below 1 or above 60 is not accepted.

Example: register a piece with model "Vanguard", escapement "lever", and jewel count 17 by calling registerPiece("Vanguard", "lever", 17).

## Certifying regulation

After completing timing tests, the recorded horologist can certify that a piece is regulated using certifyRegulated(serial). Only the horologist who recorded the piece may certify it.

## Looking up a serial record

Use getPiece(serial) to view the record for a registered piece. The record shows the model, escapement, jewel count, and whether the piece has been certified as regulated.

## Checking the total registry size

Use pieceCount() to see how many pieces have been registered in total.

## Jewel-count limits

The registry accepts jewel counts from 1 to 60. Counts outside this range cause the registration to revert.

## Open questions

- The brief does not state what happens if a horologist tries to register a piece with a serial that already exists.
- The brief does not state how a horologist proves they are the recorded horologist of a piece.