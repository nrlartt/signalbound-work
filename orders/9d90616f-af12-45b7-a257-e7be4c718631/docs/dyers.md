# Dyer Operational Checklist

Follow this checklist when logging a fresh dye vat, marking lightfast test results, and handling custom errors.

## Logging a fresh dye vat

1. Confirm you are acting as the master dyer. Only the master dyer can call recordLot.
2. Gather the plant name, mordant name, and cloth weight in grams.
3. Check that the plant is valid. An invalid plant raises BadPlant.
4. Check that the mordant is valid. An invalid mordant raises BadMordant.
5. Check that the cloth weight is between 50 and 50000 grams inclusive. A weight outside this range raises BadWeight.
6. Call recordLot(plant, mordant, clothGrams).
7. Confirm the LotRecorded event was emitted with the new lot id.

## Marking lightfast test results

1. Confirm you are acting as the master dyer. Only the master dyer can call flagLightfast.
2. Obtain the lot id to mark.
3. Check that the lot exists. A missing lot raises NoSuchLot.
4. Call flagLightfast(id, passed) with passed set to true if the test passed, or false if it did not.
5. Confirm the LightfastMarked event was emitted.

## Handling custom errors

- NotMasterDyer: the caller is not the master dyer. Verify the caller identity before retrying.
- BadPlant: the plant name is not recognised. Check the plant spelling and allowed list.
- BadMordant: the mordant name is not recognised. Check the mordant spelling and allowed list.
- BadWeight: the cloth weight is below 50 grams or above 50000 grams. Adjust the weight and retry.
- NoSuchLot: the lot id does not exist. Look up the id with lotOf before retrying.

Open questions: the full list of valid plants and mordants is not specified in the brief.