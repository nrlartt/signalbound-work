# Control-Flow Findings

## findings

OBSERVATION: `fundAcousticEpoch` updates `accRewardPerWei` (line 36), then enters a `for` loop over `rangers.length` (line 37); inside the loop it computes `due` (line 39), writes `rewardDebt[r] = (stakeWei[r] * accRewardPerWei) / 1e18` (line 40), performs external call `(bool ok, ) = r.call{value: due}("")` (line 41), then requires `ok` (line 42). (source: SpeleoSensorPool.sol lines 34-43)
OBSERVATION: The loop in `fundAcousticEpoch` is bounded only by `rangers.length`, and `rangers` grows when `depositRangerStake` pushes a new address on first deposit (line 25); no maximum length or alternative iteration mechanism is present in source. (source: SpeleoSensorPool.sol lines 22-27, 37-43)
OBSERVATION: `exitStake` checks `!frozen` (line 53), reads `amt` (line 54), sets `stakeWei[msg.sender] = 0` (line 56), decrements `totalStake -= amt` (line 57), then performs external call `msg.sender.call{value: amt}("")` (line 58) and requires `ok` (line 59). (source: SpeleoSensorPool.sol lines 52-60)
OBSERVATION: `depositRangerStake` mutates `stakeWei`, `totalStake`, and `rewardDebt` and performs no external call. (source: SpeleoSensorPool.sol lines 22-31)
OBSERVATION: No reentrancy guard, mutex, or reentrancy-related modifier is present in the contract source. (source: SpeleoSensorPool.sol lines 1-61)
OBSERVATION: `freezeCavernPool` sets `frozen = true` (line 48) and no function in the supplied source sets `frozen` back to `false`. (source: SpeleoSensorPool.sol lines 46-49)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

UNKNOWN: Whether any external call can reenter a reachable state-changing path at runtime was not established. (source: static source review only; no reviewed runtime proof record or executable trace)
UNKNOWN: Whether the `rangers.length`-driven loop can exceed gas limits for any concrete array size was not established. (source: static source review only; no gas measurement or runtime trace)
UNKNOWN: Runtime receiver behavior (revert, gas consumption, fallback logic) for addresses in `rangers` or `msg.sender` in `exitStake` was not checked. (source: static source review only; no execution environment or reviewed proof record)
