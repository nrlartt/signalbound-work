# Inspector Guide

Operational checklist for logging new hulls, updating seaworthy status after annual checks, and handling every custom error.

## Log a new hull

1. Confirm the caller holds the masterBuilder role.
2. Choose a name that is not empty.
3. Confirm the timber is not empty.
4. Confirm lengthCm is between 200 and 1500 centimetres inclusive.
5. Call recordHull(name, timber, lengthCm).
6. Expect a HullRecorded event with the new hull id.

## Update seaworthy status after an annual check

1. Confirm the caller holds the masterBuilder role.
2. Confirm the hull id exists by calling hullOf(id).
3. Record the annual check result as true (seaworthy) or false (not seaworthy).
4. Call markSeaworthy(id, status).
5. Expect a SeaworthyUpdated event.

## Handle custom errors

- NotMasterBuilder: the caller is not authorised. Verify the masterBuilder role before retrying.
- BadName: the supplied name is empty. Provide a non-empty name.
- BadTimber: the supplied timber is empty. Provide a non-empty timber.
- BadLength: lengthCm is outside 200-1500 centimetres. Provide a length within range.
- NoSuchHull: the hull id does not exist. Use hullOf(id) to confirm an id before calling markSeaworthy.

Open questions: none beyond those in README.md.