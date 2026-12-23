# CordageArchive

## What this project is

CordageArchive is Ashwick Ropewalk's onchain rope catalogue. It lets ropers catalogue finished ropes, certify proof tests, and look up catalogue entries onchain.

## Core functions

- catalogueRope(label, fibre, lengthM): catalogues a finished rope for the calling roper.
- certifyProofTest(id): certifies a proof test for a rope, callable by the rope's roper.
- ropeOf(id): views a catalogue entry by id.
- ropeTotal(): views the total number of catalogue entries.

## Length limits

Rope lengths must be between 1 and 1200 metres inclusive.

## Documentation

- docs/roper-guide.md: guild member guide to cataloguing ropes, certifying proof tests, and looking up entries.
- docs/developer-reference.md: ABI signatures, events, revert reasons, and Sepolia integration notes.

## Open questions

- The live contract address on Sepolia is not stated in the brief.
- The deployment block on Sepolia is not stated in the brief.

## No images or external links

This documentation contains no images and no external links.