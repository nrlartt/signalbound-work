# Audit: TideMillBerthLease — Rent and Due Accounting

## Scope
OBSERVATION: Reviewed only the supplied `TideMillBerthLease` Solidity source for the rent/due-accounting angle; no tests, deployment, or runtime evidence were available. (source: supplied brief and TideMillBerthLease.sol lines 1-51)
UNKNOWN: Intended business rules for bargee replacement, berth reopening, and acceptable due precision were not established. (source: supplied source only; no specification or deployment context provided)

## Findings (ranked worst first)

### 1. openLease lets any caller add rent and overwrite bargeeOf
OBSERVATION: `openLease` requires `msg.value > 0 && bargee != address(0)` and `!closed[berthId]`, then executes `berthRent[berthId] += msg.value;` and `bargeeOf[berthId] = bargee;` without checking `msg.sender` against any existing `bargeeOf[berthId]`. (source: TideMillBerthLease.sol lines 27-31)
OBSERVATION: `closeLease` requires `msg.sender == bargeeOf[berthId]`, reads `amt = berthRent[berthId]`, and refunds `amt - due` to `msg.sender`. (source: TideMillBerthLease.sol lines 33-42)
INFERENCE: A later caller can add rent and set `bargeeOf[berthId]` to an address it controls, then call `closeLease` to receive the entire accumulated `berthRent[berthId]` minus the quay due, including rent deposited by earlier bargees. (source: TideMillBerthLease.sol lines 27-42)
UNKNOWN: Whether bargee replacement is intended to be permissionless was not established. (source: supplied source only; no authorization specification provided)

### 2. Quay due is truncated by division before multiplication
OBSERVATION: `closeLease` computes `uint256 due = (amt / 10000) * quayDueBps;`. (source: TideMillBerthLease.sol line 37)
INFERENCE: For `amt` values not divisible by 10000, the remainder is discarded before multiplying by `quayDueBps`, so the recorded quay due is less than the proportional due; for `amt < 10000`, `due` is zero. (source: TideMillBerthLease.sol line 37)
INFERENCE: This causes undercollection of quay dues relative to a proportional calculation. (source: TideMillBerthLease.sol line 37)
UNKNOWN: Whether integer truncation is an accepted accounting convention for this quay was not established. (source: supplied source only; no accounting specification provided)

### 3. Closed berths have no reopen path
OBSERVATION: `openLease` requires `!closed[berthId]`, and no function sets `closed[berthId]` back to false. (source: TideMillBerthLease.sol lines 27-31 and full supplied source lines 1-51)
INFERENCE: Once `closeLease` sets `closed[berthId] = true`, that berth cannot accept new rent or leases through `openLease`. (source: TideMillBerthLease.sol lines 29, 41)
UNKNOWN: Whether permanent closure is intended behavior was not established. (source: supplied source only; no lifecycle specification provided)

## What could not be checked
UNKNOWN: No compilation, execution, deployment, or proof-of-concept was performed. (source: this review was source-only)
UNKNOWN: Wardenship/Authentication and Lease Closing/Reentrancy angles were not assessed in this unit. (source: step assignment limited to Rent and Due Accounting)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
