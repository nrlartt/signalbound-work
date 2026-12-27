# Findings — Economics / Money Flow (SpeleoSensorPool)

## Scope
OBSERVATION: This note reviews only money-flow behavior in `SpeleoSensorPool`: who can deposit, receive, and withdraw value, and where logic can cause user value loss. (source: supplied brief, step 3 objective "Read the code for the money: who can take what, when, and what a user loses when the logic is wrong"; supplied contract `SpeleoSensorPool`, lines 1-61)
OBSERVATION: No reviewed runtime proof matches the supplied source was provided for this review. (source: supplied brief, semantic evidence policy)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## Findings (ranked)

### 1. Re-deposit overwrites reward accounting without paying pending rewards
OBSERVATION: `depositRangerStake()` requires `!frozen && msg.value > 0`, adds the new deposit to `stakeWei[msg.sender]` and `totalStake`, then sets `rewardDebt[msg.sender] = (stakeWei[msg.sender] * accRewardPerWei) / 1e18` without paying any previously accrued reward. (source: SpeleoSensorPool.sol, lines 22-31)
OBSERVATION: `fundAcousticEpoch()` computes a ranger's due as `(stakeWei[r] * accRewardPerWei) / 1e18 - rewardDebt[r]` and pays it only during the epoch funding loop. (source: SpeleoSensorPool.sol, lines 34-43)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: A complete end-to-end balance trace proving exact stranded amounts for a specific deposit/fund/re-deposit sequence was not produced. (source: supplied source only; no reviewed runtime proof, no independent PoC)

### 2. Exit returns only principal stake and does not pay pending rewards
OBSERVATION: `exitStake()` reads the caller's `amt = stakeWei[msg.sender]`, requires `amt > 0`, sets stake to zero, reduces `totalStake`, and sends only `amt` to the caller; it does not compute or pay pending rewards. (source: SpeleoSensorPool.sol, lines 52-60)
OBSERVATION: `exitStake()` also does not update `rewardDebt[msg.sender]`. (source: SpeleoSensorPool.sol, lines 52-60)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: Whether forfeiture-on-exit is intended product behavior or a defect cannot be established from code alone. (source: supplied source only; no specification or tests provided)

### 3. Integer-division precision can strand small funded amounts or deny small-stake rewards
OBSERVATION: `fundAcousticEpoch()` increases `accRewardPerWei` by `(msg.value * 1e18) / totalStake` using Solidity integer division. (source: SpeleoSensorPool.sol, lines 34-36)
OBSERVATION: Per-ranger payout is computed as `(stakeWei[r] * accRewardPerWei) / 1e18 - rewardDebt[r]` using integer division. (source: SpeleoSensorPool.sol, lines 39-40)
OBSERVATION: The contract uses Solidity `^0.8.24`, so arithmetic is checked for overflow/underflow unless explicitly `unchecked`; no `unchecked` blocks are present in the supplied source. (source: SpeleoSensorPool.sol, lines 2, 22-60)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: The economic materiality of rounding/stranding for realistic stake and funding sizes cannot be established. (source: supplied source only; no deployment parameters, token/ETH value assumptions, or test cases provided)

## Money-flow observations (who can take what, when)
OBSERVATION: Any external caller can deposit ETH into their own stake via `depositRangerStake()` when not frozen and `msg.value > 0`; a first-time depositor is appended to `rangers`. (source: SpeleoSensorPool.sol, lines 22-26)
OBSERVATION: Any caller can fund rewards via `fundAcousticEpoch()` when `msg.value > 0` and `totalStake > 0`; the function distributes computed `due` amounts to ranger addresses in the `rangers` array. (source: SpeleoSensorPool.sol, lines 34-43)
OBSERVATION: A ranger can withdraw only their own recorded principal via `exitStake()` when not frozen, and the function sends `amt` to `msg.sender` after zeroing their stake and reducing `totalStake`. (source: SpeleoSensorPool.sol, lines 52-60)
OBSERVATION: No function in the supplied source transfers ETH to `coordinator` or to an arbitrary caller-supplied recipient except reward payments to addresses already stored in `rangers` and principal return to `msg.sender` in `exitStake()`. (source: SpeleoSensorPool.sol, lines 18-20, 34-43, 47-60)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## Limits / not checked
UNKNOWN: I did not check access-control takeover, two-step handover, or freeze authority beyond noting their existence in the supplied source, because those belong to other specialist angles. (source: supplied brief angle split; SpeleoSensorPool.sol, lines 18-20, 47-50)
UNKNOWN: I did not check liveness/DoS from unbounded loops, reverting receivers, or permanent freeze mechanics beyond their money-loss consequence already noted as out-of-scope for this angle. (source: supplied brief angle split; SpeleoSensorPool.sol, lines 34-44, 47-50)
UNKNOWN: I did not verify runtime behavior, gas costs, or actual on-chain balances because I only read the supplied source and no reviewed runtime proof was provided. (source: supplied source only; semantic evidence policy)
UNKNOWN: I did not assess whether the `rangers` array growth or duplicate/zero-address handling creates additional economic edge cases beyond the visible deposit/epoch/exit paths. (source: SpeleoSensorPool.sol, lines 6, 24-26, 37-43)
