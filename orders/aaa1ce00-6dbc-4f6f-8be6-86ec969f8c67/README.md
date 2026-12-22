# CaliberLedger

CaliberLedger is Mossford Clockworks' onchain restored-timepiece serial registry. It lets horologists register serviced movements, record regulation certifications, and look up serial records onchain.

## What this registry does

Horologists can register a piece with its model, escapement type, and jewel count. After timing tests, the recorded horologist can certify that a piece is regulated. Anyone can look up a serial record or check the total number of registered pieces.

## Core functions

- registerPiece(model, escapement, jewelCount): registers a restored movement
- certifyRegulated(serial): certifies regulation after timing tests
- getPiece(serial): looks up a serial record
- pieceCount(): returns the total number of registered pieces

## Who this documentation is for

- Clockmakers and horologists: see docs/horologist-guide.md
- Developers integrating with the contract: see docs/developer-reference.md

## Open questions

- The live contract address on Sepolia is not stated in the brief.
- The deployment block on Sepolia is not stated in the brief.

## How to read this documentation

Start with the horologist guide if you are registering or certifying pieces. Start with the developer reference if you are writing code that calls the contract or listens to its events.