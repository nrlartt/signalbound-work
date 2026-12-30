# audit.md

## Scope
OBSERVATION: This review covers only the project-funding and accounting angle of the supplied `SemaphoreTowerFund` source: `fundProjects`, `receive`, `pool`, and `adminFees`. (source: supplied Solidity source, functions `fundProjects` lines 41-47 and `receive` line 49)
OBSERVATION: No tests, deployment configuration, transaction trace, or reviewed proof record were supplied. (source: task brief and supplied source only)
OBSERVATION: Line-management powers and contributor reclaims are outside this unit and were not reviewed here. (source: task brief, swarm unit 3 instruction)

## Findings (ranked)

### 1. Direct ether transfers desynchronize `pool` and `adminFees` from contract balance
Severity: Medium

OBSERVATION: `receive() external payable {}` accepts ether without updating `pool`, `adminFees`, or any contribution record. (source: supplied source, `receive` line 49)
OBSERVATION: `contribute` is the only function that increases `pool`, and it credits `contribution[msg.sender]`. (source: supplied source, `contribute` lines 25-30)
OBSERVATION: `fundProjects` pays crews with `payable(crews[i]).transfer(each)` and then executes `pool -= each`. (source: supplied source, `fundProjects` lines 43-46)
INFERENCE: Ether sent directly through `receive` increases the contract balance but is not represented in `pool` or `adminFees`, so those variables no longer accurately represent the contract balance. (source: OBSERVATION lines above)
INFERENCE: Directly donated funds cannot be allocated by `fundProjects` because each payment is constrained by the stale `pool` value, and they are not reclaimable through `reclaim` because no contribution record exists. (source: OBSERVATION lines above)
Recommended fix: Either reject direct transfers in `receive`, or account for them in a separate balance variable and define an explicit allocation/reclaim path.

### 2. `fundProjects` can underflow `pool` and reverts atomically mid-loop
Severity: Medium

OBSERVATION: `fundProjects` checks only `msg.sender == lineDirector` before looping. (source: supplied source, `fundProjects` lines 41-42)
OBSERVATION: Each iteration executes `payable(crews[i]).transfer(each)` and then `pool -= each`. (source: supplied source, `fundProjects` lines 43-46)
OBSERVATION: Solidity 0.8 uses checked arithmetic, so `pool -= each` reverts if `each > pool`. (source: supplied source, `fundProjects` lines 43-46, and Solidity 0.8 checked arithmetic)
INFERENCE: If `each` exceeds the remaining `pool`, the transaction reverts after earlier iterations' transfers may have been attempted in the same atomic transaction; no partial state is committed, but the call fails and no funds are paid. (source: OBSERVATION lines above)
INFERENCE: The function does not validate that `pool` covers `crews.length * each` before paying, so callers can trigger avoidable reverts and operational failures. (source: OBSERVATION lines above)
Recommended fix: Validate the aggregate amount against `pool` before the loop, and consider a pull-payment or batched accounting pattern.

### 3. `fundProjects` uses `transfer`, which can fail for smart-contract crews
Severity: Low

OBSERVATION: `fundProjects` pays each crew with `payable(crews[i]).transfer(each)`. (source: supplied source, `fundProjects` line 44)
INFERENCE: `transfer` forwards a fixed 2300 gas stipend, so a crew implemented as a smart contract with a nontrivial receive/fallback function may reject payment and cause the whole `fundProjects` transaction to revert. (source: OBSERVATION line above and EVM `transfer` gas behavior)
Recommended fix: Use a low-level call with explicit success checking, or move to a pull-payment model where crews withdraw their own allocations.

### 4. No validation of crew list or payment amount
Severity: Low

OBSERVATION: `fundProjects` accepts `address[] calldata crews` and `uint256 each` without checking length, duplicates, zero values, or zero payments. (source: supplied source, `fundProjects` lines 41-47)
INFERENCE: The line director can pay the same address multiple times, pay zero amounts, or include an empty list; these are not accounting exploits by themselves but can waste gas or obscure project accounting. (source: OBSERVATION line above)
Recommended fix: Add explicit validation for nonempty unique crews and a positive `each`, or document that the director is trusted to supply a valid list.

## What could not be checked
UNKNOWN: Whether any deployed wrapper, trusted forwarder, or operational process prevents direct ether transfers or restricts `lineDirector` behavior; the supplied source permits any caller to send ether through `receive`. (source: supplied source, `receive` line 49)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
