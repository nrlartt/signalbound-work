# findings-economics.md

## OBSERVATIONS and INFERENCES (economics angle)

OBSERVATION: The contract tracks a single `linePot` per monthId, funded by `seedPot` calls that add `msg.value` to the mapping. There is no per-user deposit hook; only the clerk can `clearPot`, which transfers the entire month's pot to a sink address (source: lines 44-52, contract source)

OBSERVATION: `castBallot` weights each voter's seniority into `projectBallots[m][projectId]` and increments `ballotsTotal[m]` by the voter's `walkSeniority[msg.sender]`. A voter with zero seniority adds no weight and does not increase the pot's backing (source: lines 54-58, contract source)

OBSERVATION: `collectPayout` computes `due = (linePot[monthId] * walkSeniority[msg.sender]) / ballotsTotal[monthId]`. The payout is proportional to the user's seniority relative to total seniority that month; if `ballotsTotal[monthId]` is zero the operation reverts due to Solidity 0.8 division by zero (source: lines 60-66, contract source)

OBSERVATION: `clearPot` is restricted to `msg.sender == harbourClerk` and moves the remaining `linePot[monthId]` to the `sink` address. No check prevents the clerk from clearing a pot that has already been partially paid out, potentially leaving users without their proportional share (source: lines 48-52, contract source)

OBSERVATION: The `activeMonth` calculation uses `MONTH = 28 days` and integer division: `return (block.timestamp - openedAt) / MONTH`. Users near month boundaries may be assigned to the wrong month, causing payouts or ballot counts to land in a different month's bucket than expected (source: lines 13-15, contract source)

OBSERVATION: `walkSeniority` can only be increased via `setSeniority` by the harbourClerk. There is no automatic seniority decay or rebalancing; a clerk could inflate a user's weight or freeze it at an advantageous value (source: lines 22-25, contract source)

## UNKNOWN (economics angle)

UNKNOWN: Whether the integer division in `activeMonth` or `collectPayout` introduces rounding loss that systematically benefits one class of user over another, because the exact distribution of seniority across months was not supplied and the arithmetic was read only from source (source: supplied brief and contract; no runtime data)

UNKNOWN: Whether a user can be locked out of payout if `collectPayout` reverts due to `taken[monthId][msg.sender]` already being true, and whether that interaction with `clearPot` can leave residual ETH unclaimed (source: lines 60-66, contract source; no external trace provided)

UNKNOWN: The long-term solvency of the pot across multiple months when `seedPot` is called intermittently and `clearPot` is used to reset; no aggregate economic model was provided (source: supplied brief; no multi-month scenario analysis)

## Limits (economics angle)

- This note covers only the economics angle; voting mechanics, gas limits, and reentrancy are outside its scope.
- No code was compiled, run, or deployed; all findings are from static source review against the Solidity 0.8.24 brief.