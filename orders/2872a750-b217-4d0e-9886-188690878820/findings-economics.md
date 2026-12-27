# Economics Findings

## findings

OBSERVATION: In `joinAndDeposit`, when `totalPoolShares > 0`, `minted` is computed as `(msg.value * totalPoolShares) / address(this).balance` after `msg.value` has already been received by the contract, so the denominator includes the current deposit. (source: supplied source, TerraceWaterTreasury.sol lines 19-29)
INFERENCE: This mint formula prices new shares against a post-deposit balance, which yields fewer minted shares than a formula using the pre-deposit balance; this matters because a depositor's resulting share proportion is reduced relative to the pre-deposit pool exchange rate by the code's own arithmetic. (source: supplied source, TerraceWaterTreasury.sol lines 27-29)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: In `joinAndDeposit`, the function increases `shares[msg.sender]` and `totalPoolShares`, then sets `dripDebt[msg.sender] = (shares[msg.sender] * accDripPerShare) / 1e18` without reading or paying any previously accrued amount for `msg.sender`. (source: supplied source, TerraceWaterTreasury.sol lines 28-30)
OBSERVATION: In `distributeDrip`, a member's owed amount is calculated as `(shares[m] * accDripPerShare) / 1e18 - dripDebt[m]`. (source: supplied source, TerraceWaterTreasury.sol lines 39-40)
INFERENCE: Because `joinAndDeposit` resets `dripDebt` to the new total-share debt level, any previously accrued amount represented by the old `(oldShares * accDripPerShare) / 1e18 - oldDebt` is no longer represented by this formula after a subsequent deposit; this matters because a member who deposits again after `accDripPerShare` increased may not receive that previously accrued amount through this accounting path. (source: supplied source, TerraceWaterTreasury.sol lines 28-30, 36, 39-40)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: In `distributeDrip`, `accDripPerShare` is increased by `(msg.value * 1e18) / totalPoolShares` using integer division, and each member payout is computed as `(shares[m] * accDripPerShare) / 1e18 - dripDebt[m]` using integer division. (source: supplied source, TerraceWaterTreasury.sol lines 36-40)
INFERENCE: Integer division in the accumulator and per-member payout calculations can produce remainders; this matters because small wei amounts may remain undistributed in the contract balance or be distributed unevenly across members depending on share sizes and call sequence. (source: supplied source, TerraceWaterTreasury.sol lines 36-42)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

OBSERVATION: `distributeDrip` iterates over all `members` and executes `m.call{value: owed}("")` for each, reverting the whole function when a call returns `ok == false`. (source: supplied source, TerraceWaterTreasury.sol lines 37-43)
OBSERVATION: `withdrawAll` computes payout as `(s * address(this).balance) / totalPoolShares`, zeroes the caller's shares, reduces `totalPoolShares`, then executes `msg.sender.call{value: payout}("")` and reverts on failure. (source: supplied source, TerraceWaterTreasury.sol lines 52-61)
INFERENCE: Receipt of distributed drip or withdrawal proceeds depends on successful ETH transfer execution at call time; this matters because a failed transfer causes the corresponding function to revert under the shown `require` checks, blocking that payout path for that call. (source: supplied source, TerraceWaterTreasury.sol lines 41-43, 59-61)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

OBSERVATION: This review covered only the supplied `TerraceWaterTreasury` Solidity source from the money/economics angle (deposit share minting, reward accounting, drip distribution, withdrawal). (source: supplied source, TerraceWaterTreasury.sol lines 1-62)
UNKNOWN: Access-control and governance behavior (`initDirector`, director-only `triggerDroughtHalt`) was not assessed except where it gates economic entry/exit. (source: supplied source, TerraceWaterTreasury.sol lines 15-17, 47-50; outside economics angle)
UNKNOWN: Liveness/griefing behavior (unbounded member growth, permanent halt recovery path) was not fully assessed except for direct payout-path revert effects visible in money flow. (source: supplied source, TerraceWaterTreasury.sol lines 34-44, 47-50; outside economics angle)
UNKNOWN: No compilation, deployment, execution, or runtime proof was performed or available for this source. (source: task brief; no reviewed runtime proof record provided)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
