# Audit: TerraceWaterTreasury

## Findings (worst first)

### 1. Unguarded director initialization allows takeover
OBSERVATION: `initDirector(address _director)` is `external` and assigns `director = _director` without any guard, role check, or initialization flag. (source: supplied source, lines 15-17)
INFERENCE: Any caller can set or overwrite the director, enabling director takeover. (source: supplied source, lines 15-17)
UNKNOWN: Whether deployment or off-chain governance prevents this could not be established. (source: supplied source only; no deployment or runtime artifacts supplied)

### 2. Unbounded member loop with revert propagation in `distributeDrip`
OBSERVATION: `distributeDrip` loops over all `members`, pushes ETH to each member, and reverts the whole transaction if any call fails. (source: supplied source, lines 34-43)
OBSERVATION: `members` grows on first join and has no removal or bound in the supplied source. (source: supplied source, lines 22-25, 37-43)
INFERENCE: Distribution can become uncallable due to gas growth, and one reverting or ETH-rejecting member can block payouts for all members in that transaction. (source: supplied source, lines 24, 37-43)
UNKNOWN: The exact member count or callback behavior that would trigger gas exhaustion or revert in a live deployment is not established. (source: supplied source only; no runtime/gas proof provided)

### 3. `dripDebt` overwrite discards unclaimed rewards on deposit
OBSERVATION: `joinAndDeposit` sets `dripDebt[msg.sender] = (shares[msg.sender] * accDripPerShare) / 1e18` after minting shares, without settling any previously accrued amount. (source: supplied source, lines 27-30)
INFERENCE: A returning member with prior shares and increased `accDripPerShare` can lose claimable yield because the new debt is set to the full accrued value of the enlarged share balance. (source: supplied source, lines 19-31)
UNKNOWN: Exact wei-level loss for concrete states was not quantified because no transaction trace or test execution was provided. (source: supplied source, lines 19-62; no executable trace provided)

### 4. Deposit minting uses post-deposit balance, distorting share conversion
OBSERVATION: `joinAndDeposit` computes `minted = totalPoolShares == 0 ? msg.value : (msg.value * totalPoolShares) / address(this).balance` while `msg.value` is already included in `address(this).balance`. (source: supplied source, lines 21, 27)
INFERENCE: Integer division rounds down, and the inflated denominator reduces the depositor's minted shares relative to a pre-deposit-balance formula. (source: supplied source, lines 2, 27-29)
UNKNOWN: The exact economic distortion for concrete prior states was not quantified. (source: supplied source, lines 19-31; no concrete trace provided)

### 5. Checked subtraction in `distributeDrip` can revert distribution
OBSERVATION: `distributeDrip` computes `owed = (shares[m] * accDripPerShare) / 1e18 - dripDebt[m]` without an `unchecked` block. (source: supplied source, lines 39-40)
INFERENCE: If stored `dripDebt` exceeds accrued value, the subtraction underflows and reverts under Solidity 0.8 checked arithmetic, rolling back the entire distribution. (source: supplied source, lines 2, 36, 39-43)
UNKNOWN: Whether any reachable non-malicious state produces `dripDebt > accrued` solely through visible arithmetic paths is not fully established. (source: supplied source, lines 19-44; no executable trace provided)

### 6. Irreversible halt with no recovery path
OBSERVATION: `triggerDroughtHalt` sets `emergencyHalt = true` when called by the director, and no function clears it. (source: supplied source, lines 46-49)
INFERENCE: Once triggered, deposits, withdrawals, and normal operation remain blocked with no escape hatch in the supplied source. (source: supplied source, lines 19, 46-60)
UNKNOWN: Whether off-chain governance or deployment controls provide recovery could not be checked. (source: supplied source only; no deployment or runtime artifacts supplied)

## What could not be checked
OBSERVATION: No reviewed runtime proof matches the supplied source. (source: supplied brief; no reviewed runtime proof record provided)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
