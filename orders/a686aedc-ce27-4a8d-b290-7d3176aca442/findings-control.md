# Control-Flow Findings

## findings

OBSERVATION: `redeemBonds` computes `payout` as `(amt * address(this).balance) / totalBonds` at line 37 before mutating bond accounting state (source: PeljesacSaltBondPool.sol line 37).
OBSERVATION: `redeemBonds` decrements `bondBalance[msg.sender]` at line 38 and `totalBonds` at line 39 before the external call at line 40 (source: PeljesacSaltBondPool.sol lines 38-40).
OBSERVATION: The only external call in the supplied contract is `msg.sender.call{value: payout}("")` in `redeemBonds` at line 40, and its boolean result is checked by `require(ok, "redeem failed")` at line 41 (source: PeljesacSaltBondPool.sol lines 40-41).
OBSERVATION: `mintBonds` updates `bondBalance`, `totalBonds`, and `unlockAt` at lines 27-30 and contains no external call (source: PeljesacSaltBondPool.sol lines 23-30).
OBSERVATION: `setWarden` updates `warden` at line 19 and contains no external call (source: PeljesacSaltBondPool.sol lines 18-20).
OBSERVATION: `freezeSaltern` sets `paused = true` at line 47 and contains no external call (source: PeljesacSaltBondPool.sol lines 45-48).
OBSERVATION: No `for`, `while`, or `do` loop constructs are present in the supplied contract (source: PeljesacSaltBondPool.sol lines 1-49).
INFERENCE: From this control-flow angle, the observed `redeemBonds` sequence is compute payout, update bond accounting state, then perform the external ETH transfer and require success; this is an ordering observation only (source: PeljesacSaltBondPool.sol lines 37-41).
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

OBSERVATION: This note is limited to control-flow shape in the supplied source: external calls, execution ordering, and loop presence (source: PeljesacSaltBondPool.sol lines 1-49).
UNKNOWN: Access-control correctness (including `setWarden` and `freezeSaltern` authorization design) was not checked from this angle (source: supplied source only; outside control-flow angle).
UNKNOWN: Accounting/share-math correctness (including mint/redeem value calculations and fee handling) was not checked from this angle (source: supplied source only; outside control-flow angle).
UNKNOWN: Liveness/lock-state behavior (including pause/unpause design and `unlockAt`/`lockSeconds` handling) was not checked from this angle (source: supplied source only; outside control-flow angle).
UNKNOWN: Whether any control-flow ordering leads to a harmful runtime outcome was not established because no reviewed source-bound proof record with a full call trace was provided (source: supplied source and limited proof catalogue; no independent PoC for other scenarios).
