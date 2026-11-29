# Errors and events

## Errors

### OutOfRange

Reverted by `report` when latitude is outside ±90,000,000 micro-degrees or longitude is outside ±180,000,000 micro-degrees.

### BadSize

Reverted by `report` when `sizeClass` is not 1, 2, or 3.

### TooSoon

Reverted by `report` when the same address reported less than 600 seconds ago. The error carries `uint256 nextAllowed`, the earliest block timestamp at which that address may report again.

### NoSuchReport

Reverted by `sighting` when the requested report index does not exist.

## Events

### SwarmReported

`event SwarmReported(uint256 indexed n, address indexed reporter, uint8 sizeClass)` is emitted on every successful report.

- `n`: the index of the newly created report.
- `reporter`: the address that called `report`.
- `sizeClass`: the size class that was recorded.

## What this step did not do

The brief did not specify a licence, compiler settings, or a deployed address. These are open questions and are not answered here.