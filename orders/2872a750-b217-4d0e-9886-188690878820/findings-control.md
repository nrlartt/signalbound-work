# Control-Flow Findings: TerraceWaterTreasury

## Scope
OBSERVATION: This note reviews only control-flow shape in the supplied `TerraceWaterTreasury` source: reentrancy surfaces, loops, external calls, and operation ordering. (source: supplied brief "step 4 of 5: specialist - Read the code for its shape: reentrancy, loops that do not end, external calls, and the order in which things happen"; TerraceWaterTreasury.sol lines 1-62)
OBSERVATION: No reviewed runtime proof matches the supplied source; no exploitation or safety is asserted. (source: supplied brief "No reviewed runtime proof matches the supplied source. Do not assert exploitation or safety; report source observations and unresolved hypotheses.")

## Findings

### 1. Unbounded push-payment loop with revert propagation in `distributeDrip` (highest control-flow risk)
OBSERVATION: `distributeDrip` increments `accDripPerShare` globally, then iterates `for (uint256 i = 0; i < members.length; i++)` over the full `members` array; for each member it computes `owed`, writes `dripDebt[m]`, performs an external call `(bool ok, ) = m.call{value: owed}("")`, and reverts the entire transaction on failure with `require(ok, "push failed")`. (source: TerraceWaterTreasury.sol lines 34-44)
OBSERVATION: `members` grows when a new address joins (`members.push(msg.sender)`) and there is no removal or bound in the supplied source. (source: TerraceWaterTreasury.sol lines 22-25, 37-43)
INFERENCE: The loop's gas cost grows linearly with `members.length`, so distribution can become uncallable if the loop exceeds available gas; additionally, any member address whose callback reverts (or rejects Ether) causes the require to revert, blocking distribution for all members in the same transaction. (source: TerraceWaterTreasury.sol lines 24, 37-43)
UNKNOWN: The exact member count or callback behavior that would trigger gas exhaustion or revert in a live deployment is not established. (source: supplied source only; no runtime/gas proof provided)

### 2. Reentrancy surface during mid-loop external calls in `distributeDrip`
OBSERVATION: `distributeDrip` makes an external call to each member (`m.call{value: owed}("")`) after updating that member's `dripDebt` but before later members are processed; the function has no reentrancy guard and does not check `emergencyHalt`. (source: TerraceWaterTreasury.sol lines 34-43)
OBSERVATION: At the point of each external call, global `accDripPerShare` has already been increased for the whole distribution, the current member's debt is updated, but remaining members' debts are not yet updated. (source: TerraceWaterTreasury.sol lines 36-43)
INFERENCE: A malicious or contract-controlled member can receive execution control during `distributeDrip` and may re-enter other public functions (`joinAndDeposit`, `withdrawAll`, `distributeDrip`, `triggerDroughtHalt` subject to their own checks), creating a mixed-state window; the concrete impact depends on callable paths and balances. (source: TerraceWaterTreasury.sol lines 19-31, 34-44, 52-61)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

### 3. `withdrawAll` follows checks-effects-interactions ordering for its own state
OBSERVATION: `withdrawAll` checks halt and nonzero shares, computes `payout` from current contract balance and `totalPoolShares`, sets `shares[msg.sender] = 0` and decrements `totalPoolShares`, then performs the external call `msg.sender.call{value: payout}("")` and requires success. (source: TerraceWaterTreasury.sol lines 52-61)
INFERENCE: Because the sender's shares and `totalPoolShares` are reduced before the external call, a reentrant call into `withdrawAll` would hit `require(s > 0, "none")` for the same sender; this ordering reduces same-function reentrancy withdrawal repetition. (source: TerraceWaterTreasury.sol lines 54-60)
UNKNOWN: Whether cross-function reentrancy from `withdrawAll` into other state-changing paths can produce harmful state under all conditions is not established. (source: TerraceWaterTreasury.sol lines 52-61; no reviewed runtime proof)

### 4. `joinAndDeposit` has no external call but updates state after balance-dependent computation
OBSERVATION: `joinAndDeposit` performs no external call; it pushes a new member on first join, computes `minted` using `address(this).balance` (which includes the received `msg.value` during execution), updates `shares` and `totalPoolShares`, then overwrites `dripDebt[msg.sender]`. (source: TerraceWaterTreasury.sol lines 19-31)
INFERENCE: From a control-flow/reentrancy angle, `joinAndDeposit` does not expose an external-call reentry point; the ordering of mint computation and debt overwrite is an accounting-semantics concern rather than a control-flow exploit surface. (source: TerraceWaterTreasury.sol lines 19-31)

## Limits
UNKNOWN: No reviewed runtime proof was available to bind any exploit hypothesis to an executed trace for this contract. (source: supplied brief "No reviewed runtime proof matches the supplied source.")
UNKNOWN: Gas limits, actual deployed member counts, and real callback/revert behavior of member addresses were not observable. (source: supplied source only; no deployment, transaction, or gas trace provided)
UNKNOWN: Cross-function reentrancy reachability across all public entry points was not fully modeled as an executable trace. (source: TerraceWaterTreasury.sol lines 15-61; static source review only)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
