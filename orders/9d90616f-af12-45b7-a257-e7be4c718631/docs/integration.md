# Integration Reference

This page documents every function, view, and event in DyeLotBook.

## recordLot

Inputs: plant (string), mordant (string), clothGrams (integer).
Outputs: none.
Errors: NotMasterDyer, BadPlant, BadMordant, BadWeight.
Call example: recordLot("weld", "alum", 1000).

## flagLightfast

Inputs: id (integer), passed (boolean).
Outputs: none.
Errors: NotMasterDyer, NoSuchLot.
Call example: flagLightfast(3, true).

## lotOf

Inputs: id (integer).
Outputs: the lot record for that id, including plant, mordant, and clothGrams.
Errors: none documented in the brief.
Call example: lotOf(3).

## lotCount

Inputs: none.
Outputs: total number of lots recorded.
Errors: none documented in the brief.
Call example: lotCount().

## lightfastCount

Inputs: none.
Outputs: number of lots marked lightfast.
Errors: none documented in the brief.
Call example: lightfastCount().

## LotRecorded

Inputs: lot id, plant, mordant, clothGrams.
Outputs: none.
Emitted when recordLot successfully logs a new dye vat.

## LightfastMarked

Inputs: lot id, passed.
Outputs: none.
Emitted when flagLightfast marks a lot's lightfast result.

## Reconstructing lightfast lots from event logs

1. Collect all LotRecorded events to build the full list of lots and their ids.
2. Collect all LightfastMarked events.
3. For each LightfastMarked event where passed is true, add that lot id to the lightfast set.
4. If a lot id appears in multiple LightfastMarked events, use the most recent event to determine its current status.
5. Cross-check the reconstructed lightfast set against the lightfastCount view.

Open questions: the deployed contract address and creation block are not specified in the brief. The complete list of valid plants and mordants is not specified in the brief.