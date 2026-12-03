# SkeinStock Fuzz Property

## Property

A handler calls `restock`, `reserve`, `release`, and `ship` with bounded arguments while tracking ghost state. Four invariants must hold after every call:

- `invariant_Conservation`: `initial + totalRestocked == available + reserved + shipped`
- `invariant_NoNegativeViews`: each view equals the handler's own shadow count
- `invariant_ShippedMonotone`: `shipped` never decreases between calls
- `invariant_ReserveBound`: `reserved` never exceeds `initial + totalRestocked - shipped`

## Planted bug

A planted bug in `ship` that forgets to reduce `reserved` before increasing `shipped` breaks `invariant_Conservation` and `invariant_NoNegativeViews`: reserved units would be counted both as still reserved and as shipped, so the ledger no longer balances and the views diverge from the ghost counts.

## Result

The clean code passes the fuzz suite; the buggy variant is rejected by the invariant tests.