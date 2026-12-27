# Specification

## Interfaces

- Provide a module interface named routeCisterns that accepts an inflow amount in liters and a collection of terrace descriptors.
- The interface returns a routing result containing a per-terrace results collection and an unallocated liters value.
- The interface must not mutate the caller-provided terrace collection or terrace descriptors.
- The module must be provided at src/cistern-router.mjs.
- The package must expose a working test command using the Node.js native test runner.

## Data model

- Terrace descriptor:
  - id: identifier for the terrace.
  - priority: numeric priority; larger numbers are higher priority.
  - capacityLiters: total cistern capacity in liters.
  - currentLevelLiters: current stored volume in liters.
  - lossRate: dimensionless transit seepage loss rate.
- Free headroom: capacityLiters minus currentLevelLiters.
- Per-terrace routing record:
  - id: terrace identifier.
  - delivered: net liters stored in that terrace after transit seepage.
  - overflow: liters not stored for that terrace at that routing step; exact meaning is an open question.
- Routing result:
  - results: ordered collection of per-terrace routing records.
  - unallocated: liters remaining after routing.

## Requirements

- Process terraces in descending numeric priority order.
- Do not mutate caller-provided input arrays or objects.
- Compute storable volume using free headroom, not total capacity.
- Reject negative inflow.
- Reject negative capacity.
- Reject negative current level.
- Reject any terrace whose free headroom is negative.
- Reject loss rates less than zero or greater than or equal to one.
- Account for transit seepage so gross draw from remaining inflow equals net delivered divided by one minus loss rate, capped by remaining inflow.
- Ensure net delivered does not exceed free headroom.
- Subtract gross draw from remaining inflow, not net delivered.
- Produce one result record per processed terrace.
- Return unallocated inflow after all terraces have been processed.
- When loss rate is zero, gross draw and net delivered are equal.
- Preserve stable ordering for terraces with equal priority as an implementation choice unless later clarified; this is an open question.

## Formats

- Input and output volumes are numeric liter values.
- Priority is numeric.
- Loss rate is a dimensionless number in the half-open range from zero up to but not including one.
- The module is intended for a Node.js package using ECMAScript modules.
- The required module path is src/cistern-router.mjs.
- The required test path is test/cistern-router.test.mjs.

## Errors

- Invalid numeric ranges must cause an error.
- The function must not partially mutate caller data before reporting an error.
- Validation must cover negative inflow, negative capacity, negative current level, negative free headroom, and invalid loss rates.
- Error type and message text are an open question unless clarified by later project decisions.
- Behavior for non-array terrace collections, non-object terrace descriptors, missing fields, or non-finite numeric values is an open question unless clarified by later project decisions.

## Test cases

- Higher priority terrace receives available inflow before lower priority terrace.
- Original terrace input order remains unchanged after routing.
- Terrace with current level uses only free headroom.
- Zero loss rate stores the full gross draw up to headroom.
- Positive loss rate draws more gross inflow than net stored amount, with remaining inflow reduced by gross draw.
- Negative inflow is rejected.
- Negative capacity is rejected.
- Negative current level is rejected.
- Loss rate below zero is rejected.
- Loss rate of one is rejected.
- Loss rate above one is rejected.
- When total free headroom is less than inflow, unallocated equals the leftover gross inflow.
- When inflow is zero, every terrace receives zero net delivery and unallocated is zero.
- Terraces with zero free headroom receive zero net delivery.
- Equal-priority terraces preserve input order if that behavior is selected; this is an open question to confirm.
