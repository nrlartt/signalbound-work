# ThreadLot errors

## NoColour

Raised by register when colourHex is zero.

## BadLength

Raised by register when metres is outside the range 1 to 2000 inclusive.

## BadPly

Raised by register when ply is outside the range 2 to 12 inclusive.

## NotRegistrant

Raised by retire when the caller is not the registrant of the lot.

## AlreadyRetired

Raised by retire when the lot has already been retired.

## UnknownLot

Raised by lotInfo and retire when the lot does not exist.

## Open questions

- The brief does not state whether these are Solidity custom errors, require statements, or revert strings.
- The brief does not state the revert message text associated with any error.
- The brief does not state whether UnknownLot is raised by lotCount for any input, since lotCount takes no parameters.