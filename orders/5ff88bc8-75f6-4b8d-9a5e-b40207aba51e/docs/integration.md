# Integration Reference

## recordHull(name, timber, lengthCm)

Arguments: name (string), timber (string), lengthCm (uint). Returns: the new hull id. Errors: NotMasterBuilder, BadName, BadTimber, BadLength. Example: recordHull("Keelwing", "oak", 450).

## markSeaworthy(id, status)

Arguments: id (uint), status (bool). Returns: none. Errors: NotMasterBuilder, NoSuchHull. Example: markSeaworthy(3, true).

## hullOf(id)

Arguments: id (uint). Returns: name, timber, lengthCm, seaworthy. Errors: NoSuchHull. Example: hullOf(3).

## hullCount()

Arguments: none. Returns: total hull count. Errors: none. Example: hullCount().

## seaworthyCount()

Arguments: none. Returns: count of seaworthy hulls. Errors: none. Example: seaworthyCount().

## HullRecorded

Fields: id, name, timber, lengthCm. Emitted when recordHull succeeds.

## SeaworthyUpdated

Fields: id, status. Emitted when markSeaworthy succeeds.

## Reconstruct the list of seaworthy hulls from event logs

1. Scan all HullRecorded events to learn every hull id that exists.
2. Scan all SeaworthyUpdated events in order and apply each status to its hull id.
3. Hulls with no SeaworthyUpdated event have an unknown status; treat them as not seaworthy unless the brief states otherwise.
4. Collect every hull whose final status is true.

Open questions: the deployed contract address and creation block are not stated in the brief.