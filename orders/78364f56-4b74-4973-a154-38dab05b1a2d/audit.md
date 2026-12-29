# Audit: PavilionGuidePool

## Scope
OBSERVATION: This audit reviews only the supplied `PavilionGuidePool` Solidity source and the four carried specialist notes (`findings-math.md`, `findings-permissions.md`, `findings-economics.md`, `findings-control.md`). (source: supplied brief and carried files)
OBSERVATION: No reviewed runtime proof matches the supplied source. (source: supplied brief semantic evidence policy)

## Ranked findings

### 1. Settlement accounting leaves `totalTips` uncleared (Critical)
OBSERVATION: `tip()` credits `owed[manager] += fee` and increases `totalTips += msg.value - fee` while the contract receives full `msg.value` (PavilionGuidePool.sol lines 28-30). (source: PavilionGuidePool.sol lines 28-30; findings-economics.md)
OBSERVATION: `settleAll()` adds `(totalTips / totalShifts) * shifts[g]` to `owed[g]`, clears each `shifts[g]` and `totalShifts`, but does not reduce or reset `totalTips` (PavilionGuidePool.sol lines 33-40). (source: PavilionGuidePool.sol lines 33-40; findings-math.md; findings-economics.md)
INFERENCE: Because `totalTips` remains unchanged after settlement, later settlements after new shifts can credit obligations using the same `totalTips` value, creating an unresolved accounting-mismatch hypothesis. (source: PavilionGuidePool.sol lines 28-30, 33-40; findings-economics.md)
INFERENCE: `cashOut()` sends the recorded `amt` from contract balance and reverts on failed send, so any accounting mismatch would surface as transfer failure or limited payout depending on balance and sequence. (source: PavilionGuidePool.sol lines 42-48; findings-economics.md)

### 2. Cash-out uses call-before-clear ordering (High)
OBSERVATION: `cashOut()` reads `amt = owed[msg.sender]`, requires `amt > 0`, performs `payable(msg.sender).call{value: amt}("")`, requires success, then sets `owed[msg.sender] = 0` (PavilionGuidePool.sol lines 42-48). (source: PavilionGuidePool.sol lines 42-48; findings-control.md)
INFERENCE: The external call occurs while `owed[msg.sender]` still holds the prior value, which is a reentrancy-ordering risk hypothesis; completion into an unintended outcome is not established from source alone. (source: PavilionGuidePool.sol lines 42-48; findings-control.md)

### 3. Unrestricted shift logging can distort shares (High)
OBSERVATION: `logShifts(address guide, uint256 n)` is external and has no sender authorization check before mutating `listed`, `guides`, `shifts[guide]`, and `totalShifts` (PavilionGuidePool.sol lines 16-20). (source: PavilionGuidePool.sol lines 16-20; findings-permissions.md)
INFERENCE: Any caller can add guides or inflate recorded shifts, which can distort later settlement shares; the intended authorization model is not stated. (source: PavilionGuidePool.sol lines 16-20, 33-38; findings-permissions.md)

### 4. Unrestricted settlement and unbounded guide loop (Medium)
OBSERVATION: `settleAll()` is external with no access control and loops `for (uint256 i = 0; i < guides.length; i++)` over all guides (PavilionGuidePool.sol lines 32-39). (source: PavilionGuidePool.sol lines 32-39; findings-permissions.md; findings-control.md)
OBSERVATION: `logShifts()` can grow `guides` via `guides.push(guide)` when unlisted (PavilionGuidePool.sol line 17). (source: PavilionGuidePool.sol line 17; findings-control.md)
INFERENCE: Anyone can trigger settlement and execution cost grows with `guides.length`, creating a gas-scaling denial-of-settlement hypothesis for large lists. (source: PavilionGuidePool.sol lines 17, 32-39; findings-control.md)

### 5. Math edge cases: division, truncation, and fee bound (Medium)
OBSERVATION: `settleAll()` computes `(totalTips / totalShifts) * shifts[g]` using integer division before multiplication (PavilionGuidePool.sol line 36). (source: PavilionGuidePool.sol line 36; findings-math.md)
OBSERVATION: `setFee(uint256 pct)` assigns `feePercent = pct` with no upper bound (PavilionGuidePool.sol lines 22-25), and `tip()` computes `fee = (msg.value * feePercent) / 100` then `totalTips += msg.value - fee` (PavilionGuidePool.sol lines 28-30). (source: PavilionGuidePool.sol lines 22-30; findings-math.md)
INFERENCE: When `totalShifts` is zero, line 36 reverts under Solidity 0.8 checked division; integer truncation can leave remainder wei unassigned; if `feePercent > 100`, `msg.value - fee` reverts under Solidity 0.8 checked arithmetic. (source: PavilionGuidePool.sol lines 22-30, 36; findings-math.md)

## What could not be checked
UNKNOWN: The intended authorization model for `logShifts` and `settleAll`, and the intended rule for resetting or carrying over `totalTips`, could not be established. (source: PavilionGuidePool.sol lines 16-20, 32-40; no specification provided)
UNKNOWN: No compilation, tests, deployment, runtime trace, gas measurements, or actual ETH-balance reconciliation were performed. (source: this review was source-and-notes only)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
