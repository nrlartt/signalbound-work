# audit.md

## Scope
OBSERVATION: This review covers only the contributor-reclaim angle of the supplied `SemaphoreTowerFund` source: `contribute` and `reclaim`, including the seven-day window and behavior of contributing smart contracts. (source: supplied Solidity source, functions `contribute` lines 25-30 and `reclaim` lines 31-39)
OBSERVATION: No tests, deployment configuration, transaction trace, or reviewed proof record were supplied. (source: task brief and supplied source only)
OBSERVATION: Line-management powers and project-funding/accounting are outside this unit and were not reviewed here. (source: task brief, swarm unit 2 instruction)

## Findings (ranked)

### 1. Reentrancy-prone ordering in `reclaim`
Severity: High (defensive concern; exploitability not established)

OBSERVATION: `reclaim` computes `amount` and `fee`, then executes `(bool ok, ) = msg.sender.call{value: amount - fee}("")` before updating state. (source: supplied source, `reclaim` lines 31-37)
OBSERVATION: `contribution[msg.sender] = 0; adminFees += fee; pool -= amount;` occur only after the external call succeeds. (source: supplied source, `reclaim` lines 37-39)
OBSERVATION: `contribute` sets `donatedAt[msg.sender] = block.timestamp` and adds to `contribution`/`pool`; `reclaim` allows execution while `block.timestamp < donatedAt[msg.sender] + 7 days`. (source: supplied source, `contribute` lines 25-30; `reclaim` line 34)
INFERENCE: A contributing smart contract can receive the payout and call back into `reclaim` while `contribution[msg.sender]` is still nonzero, so the call-before-update pattern is reentrancy-prone. (source: OBSERVATION lines 31-39 above)
INFERENCE: Solidity 0.8 checked subtraction means recursive `pool -= amount` can revert once `pool` is exhausted, so a call-before-update pattern alone does not prove a drain. (source: supplied source, `reclaim` lines 37-39, and Solidity 0.8 checked arithmetic)
INFERENCE: If reentry were reachable, it could affect accounting for other contributors' credited pool, but this remains a hypothesis without a reviewed proof record. (source: OBSERVATION lines 31-39 above)
Recommended fix: Apply checks-effects-interactions by clearing `contribution[msg.sender]` and updating `pool`/`adminFees` before the external call, or add a reentrancy guard while retaining the cached payout amount.

### 2. Seven-day reclaim window resets for the full accumulated contribution
Severity: Medium

OBSERVATION: Every `contribute` call executes `contribution[msg.sender] += msg.value;` and `donatedAt[msg.sender] = block.timestamp;`. (source: supplied source, `contribute` lines 27-29)
OBSERVATION: `reclaim` uses the full `contribution[msg.sender]` and a single window check against `donatedAt[msg.sender] + 7 days`. (source: supplied source, `reclaim` lines 32-34)
INFERENCE: A new top-up contribution resets the reclaim deadline for the contributor's entire previously accumulated balance, not only the new amount. (source: OBSERVATION above)
INFERENCE: This can delay when funds become unavailable for project funding and can surprise contributors who expect earlier deposits to age out independently. (source: OBSERVATION above)
Recommended fix: Track deposits as separate records with per-deposit timestamps and amounts, or preserve the original timestamp and apply a separate window only to the new amount.

## What could not be checked
UNKNOWN: Whether any deployed wrapper, trusted forwarder, or operational process prevents contracts from contributing; the supplied source allows any `msg.sender` to call `contribute` and `reclaim`. (source: supplied source, `contribute` lines 25-30 and `reclaim` lines 31-39)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
