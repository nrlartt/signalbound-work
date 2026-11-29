# Function reference

## report

`report(int32 latE6, int32 lonE6, uint8 sizeClass)` records a new sighting.

### Parameters

- `latE6`: latitude in micro-degrees. Valid range is -90,000,000 to 90,000,000 inclusive.
- `lonE6`: longitude in micro-degrees. Valid range is -180,000,000 to 180,000,000 inclusive.
- `sizeClass`: the size class of the sighting. Must be 1, 2, or 3.

### Return values

The brief does not state a return value for `report`.

### Reverts

- `OutOfRange` when latitude is outside ±90,000,000 or longitude is outside ±180,000,000.
- `BadSize` when `sizeClass` is not 1, 2, or 3.
- `TooSoon(uint256 nextAllowed)` when the same address reported less than 600 seconds ago. `nextAllowed` is the earliest timestamp at which that address may report again.

## total

`total()` returns the number of reports.

### Parameters

None.

### Return values

A `uint256` equal to the count of stored reports.

### Reverts

The brief does not list any revert conditions for `total`.

## sighting

`sighting(uint256 n)` returns the stored report at index `n`.

### Parameters

- `n`: the zero-based index of the report to retrieve.

### Return values

The stored report, which includes the reporter address, block time, micro-degree coordinates, and size class.

### Reverts

- `NoSuchReport` when `n` does not correspond to an existing report.

## SwarmReported event

`event SwarmReported(uint256 indexed n, address indexed reporter, uint8 sizeClass)` is emitted whenever a report is successfully recorded.

### Parameters

- `n`: the report index.
- `reporter`: the address that submitted the report.
- `sizeClass`: the size class reported.

## What this step did not do

The brief did not specify a licence, compiler settings, or a deployed address. These are open questions and are not answered here.