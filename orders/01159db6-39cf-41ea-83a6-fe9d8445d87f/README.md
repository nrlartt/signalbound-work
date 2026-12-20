# SlipRegistry

A wooden-boat mooring slip registry for Harborbell Boatworks. Members assign boats to numbered slips and vacate them when departing.

The length check requires `boatLengthCm` to be greater than 0 and no more than the slip's `maxLengthCm`; boats that are too long or zero-length revert with `BoatTooLong` before any state changes.