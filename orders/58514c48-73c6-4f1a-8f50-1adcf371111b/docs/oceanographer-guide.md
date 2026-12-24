# Oceanographer Guide

## Logging a newly surveyed vent

As a shipboard surveyor, use logVent to register a deep-sea hydrothermal vent you have surveyed. Provide the site name, mineral class, depth in meters, and temperature in tenths of degrees Celsius.

## Valid measurement bounds

Depth must be between 500 and 11000 meters inclusive. Temperature must be between 50.0 and 450.0 degrees Celsius inclusive. Because temperature is recorded in tenths of a degree, 50.0 C is 500 tenths and 450.0 C is 4500 tenths.

## Confirming a site after sample verification

After physical samples verify the site, the discoverer calls confirmVent with the vent id to confirm the record.

## Querying vent records

Use getVent(id) to retrieve a single vent record by its id. Use ventTotal() to read the total number of vents logged in the registry.

## Open questions

- The brief does not state who the discoverer is or how discoverer status is assigned.
- The brief does not state what happens if a non-discoverer calls confirmVent beyond the revert condition.
- The brief does not state the exact fields returned by getVent.