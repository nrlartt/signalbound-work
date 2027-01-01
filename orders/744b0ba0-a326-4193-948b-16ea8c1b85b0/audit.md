# Independent Security Review: LinearVestingPool.sol

## Scope
OBSERVATION: The reviewed artifact is the supplied Solidity source `LinearVestingPool.sol` (pragma `^0.8.24`, contract `LinearVestingPool`, lines 1-60). (source: supplied brief source, lines 1-60)
OBSERVATION: The brief states no reviewed runtime proof record matches this source. (source: brief evidence policy)
INFERENCE: This report is a static source review only; findings are unresolved hypotheses, not established exploits. (source: supplied brief source, lines 1-60; brief evidence policy)

## Findings (worst first)

### 1. `claim()` updates state after external call (High)
OBSERVATION: `claim()` computes `amount = vested(msg.sender) - g.claimed` (line 45), performs `(bool ok,) = msg.sender.call{value: amount}("")` (line 47), requires success (line 48), then updates `g.claimed += amount` (line 49). (source: LinearVestingPool.sol, lines 42-50)
OBSERVATION: `vested()` derives the claimable amount from `g.total`, `g.start`, `g.duration`, and `block.timestamp`, and does not consult `g.claimed` or `g.revoked` (lines 31-38). (source: LinearVestingPool.sol, lines 31-38)
INFERENCE: Because `g.claimed` is updated after the external call, a contract beneficiary with reentrant code could call `claim()` again before line 49 executes; repeated-claim impact is a hypothesis, not a confirmed outcome. (source: LinearVestingPool.sol, lines 45-49)
INFERENCE: Moving `g.claimed += amount` before the external call and/or adding a reentrancy guard would reduce this risk. (source: LinearVestingPool.sol, lines 45-49)

### 2. `revoke()` sends `total - claimed` and ignores vesting/revoked state (High)
OBSERVATION: `revoke()` is admin-only (line 53), sets `g.revoked = true` (line 55), computes `unvested = g.total - g.claimed` (line 56), and sends `unvested` to `admin` (lines 57-58). (source: LinearVestingPool.sol, lines 52-59)
OBSERVATION: The `revoked` field is never read by `vested()` or `claim()` (lines 31-50). (source: LinearVestingPool.sol, lines 7-12, 31-50, 55)
INFERENCE: `total - claimed` includes vested-but-unclaimed amounts, so revocation may remove funds a beneficiary could otherwise claim; the operational/authorization impact is a hypothesis. (source: LinearVestingPool.sol, lines 31-38, 52-59)
INFERENCE: `revoke()` is not idempotent; a second call recomputes the same `unvested` and attempts another transfer, which may revert if contract balance is insufficient. (source: LinearVestingPool.sol, lines 55-58)

### 3. `createGrant()` overwrites existing grant accounting (Medium)
OBSERVATION: `createGrant()` is admin-only and payable (lines 21-22) and assigns `grants[beneficiary] = Grant({total: msg.value, claimed: 0, ...})` without checking for an existing grant or settling prior obligations (lines 23-29). (source: LinearVestingPool.sol, lines 21-30)
INFERENCE: Replacing a grant resets `claimed` and `total` for the same beneficiary while prior ETH may remain in the contract, creating a fund-accounting mismatch hypothesis. (source: LinearVestingPool.sol, lines 21-30, 42-59)

### 4. Missing input validation for grant parameters (Low)
OBSERVATION: `createGrant()` does not validate `beneficiary != address(0)`, `duration > 0`, or expected `start`/`msg.value` constraints (lines 21-29). (source: LinearVestingPool.sol, lines 21-29)
OBSERVATION: When `elapsed >= g.duration`, `vested()` returns `g.total` (lines 35-36), so a zero-duration grant becomes immediately fully vested once `block.timestamp >= start`. (source: LinearVestingPool.sol, lines 34-37)
INFERENCE: These cases can create unusable or surprising grants, but they are configuration/edge-case risks rather than a demonstrated exploit. (source: LinearVestingPool.sol, lines 21-37)

## What could not be checked
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: Whether `admin` or beneficiaries are EOAs or contracts, and whether reentrant receivers exist in deployment, could not be established. (source: LinearVestingPool.sol, lines 18-19, 21-30, 42-59; no deployment/context data)
UNKNOWN: Actual contract ETH balance, other grant state, and on-chain transaction history were not available, so real fund exposure could not be confirmed. (source: supplied brief source only; no chain state)
UNKNOWN: No compilation, static analysis, fuzzing, deployment, or runtime test was performed. (source: this review was a read-only source inspection)
