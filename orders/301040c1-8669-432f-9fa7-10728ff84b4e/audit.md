# audit.md: BoilerFund panel judgement

## Scope and method

OBSERVATION: The listing has 61 lines; the SPDX line is line 1, the pragma is line 2, and the contract closes at line 61. (source: brief listing, counted)
OBSERVATION: I re-numbered every finding against that listing. Several notes cite line numbers that do not match it (for example `topUp` at lines 24-26, 38-40 and 41-42, and `sweep` at lines 46-48, 65-68 and 73-75), so those numbers were not reused. (source: findings-math.md, findings-permissions.md, findings-control.md, findings-economics.md compared with the listing)
OBSERVATION: No reviewed runtime proof record was supplied. Every trace below is a hand trace of the source, not an executed test. (source: brief evidence policy; step audit checks report 0 reviewed records)

## Findings, worst first

### 1. High: `sweep` is callable by the keeper from deployment and takes all stakers' principal (lines 8, 56-59)

OBSERVATION: `lastTopUp` is never assigned in the constructor, so it starts at 0. (source: lines 8, 16-18)
OBSERVATION: The check on line 58 is `block.timestamp > lastTopUp + 30 days`. (source: line 58)
INFERENCE: Hand trace: deploy, then `stake()` with 10 ETH, then keeper calls `sweep(k)`. With `lastTopUp` = 0 the check is `block.timestamp > 2592000`, which is true. Line 59 sends the full balance (10 ETH) to `k`, and `staked[alice]` still reads 10 ETH with no ETH behind it. (source: lines 8, 16-18, 58-59)
INFERENCE: Two notes had this wrong. findings-economics.md and findings-control.md say a keeper who never tops up cannot trigger sweep, and findings-permissions.md says the window opens only after an initial 30-day quiet period. In fact the keeper needs no inaction at all until the first `topUp`, because `lastTopUp` starts at 0. (source: lines 8, 32, 58; the three notes)
INFERENCE: After a sweep, `unstake` fails at the `require(ok)` on line 50 because the call has no balance to send. Stakers cannot recover their funds. Further `stake()` deposits can be swept again after each quiet period. (source: lines 49-50)
INFERENCE: `transfer` forwards 2300 gas, so a contract `to` with a heavy receive function reverts the sweep. The keeper can simply pick another address, so this is not an independent finding. (source: line 59)
OBSERVATION: The permissions note's claim that `to` could re-enter `sweep` is not supported: the re-entrant caller would be `to`, not the keeper, so line 57 reverts it, and 2300 gas cannot fund a re-entry. (source: lines 57, 59; findings-permissions.md)
Fix: initialise `lastTopUp` in the constructor, cap what `sweep` may take to non-principal funds (`address(this).balance - totalStaked`), and use `call` with a revert check.

### 2. High (hypothesis): newcomers claim rewards earned before they staked (lines 20-24, 36-37, 40-44)

OBSERVATION: `stake` does not touch `debt`, so a new staker's debt is 0. (source: lines 20-24)
INFERENCE: Hand trace: Alice stakes 10e18, so `totalStaked` = 10e18. Keeper `topUp` of 20e18 gives `accPerShare` += (20e18/10e18)*1e12 = 2e12. Bob stakes 10e18 with debt 0. Bob's `pending` is 10e18*2e12/1e12 - 0 = 20e18, and Alice's is also 20e18. The contract holds 40e18. If both claim 20e18, the balance is 0 and the second claimant's payment is made from the other staker's principal. Any later `unstake` then fails. (source: lines 20-24, 30, 37, 42)
Fix: settle pending and set `debt = staked * accPerShare / 1e12` in `stake`.

### 3. High (hypothesis): `claim` sends before updating debt (lines 40-44)

OBSERVATION: Line 42 sends `p` before line 44 sets `debt`. (source: lines 40-44)
INFERENCE: Hand trace: a contract staker with `pending` = 2e18 calls `claim`. Its receive function calls `claim` again, and `pending` is unchanged, so another 2e18 goes out. When the balance falls below `p`, the innermost send fails and its `require` reverts. If the attacker's receive wraps the re-entry in a low-level call or try/catch, the outer frames survive. Total paid is n×p, bounded by the balance, which includes others' principal. (source: lines 41-44)
INFERENCE: This depends on `pending` being above 0, which finding 2 makes easy to reach. It was not executed. (source: lines 37, 41)
Fix: update `debt` before the send, and add a reentrancy guard.

### 4. Medium: precision loss and stranded top-ups (lines 29-30)

OBSERVATION: Line 30 is `(msg.value / totalStaked) * 1e12`. (source: line 30)
INFERENCE: Hand trace: `totalStaked` = 100e18 and a top-up of 150e18 gives 1*1e12, so 50e18 of the top-up earns nothing. A top-up below `totalStaked` adds 0 outright. (source: line 30)
OBSERVATION: When `totalStaked` is 0, line 29 skips the update while `lastTopUp` is still set and the ETH is still received. (source: lines 29-32)
INFERENCE: The stranded ETH is never credited to stakers. It stays in the balance and is exposed to `sweep`. (source: lines 29-32, 59)
Fix: compute `msg.value * 1e12 / totalStaked` and revert or queue the top-up when `totalStaked` is 0.

### 5. Medium: `unstake` leaves debt unchanged, which can block `claim` (lines 36-37, 47-52)

INFERENCE: Hand trace: `accPerShare` = 2e12 and Alice has staked 10e18 and claimed, so `debt` = 20e18. After `unstake(5e18)`, `pending` is 5e18*2e12/1e12 - 20e18, which is below 0. Checked arithmetic in 0.8.24 reverts, so `claim` fails until `accPerShare` reaches 4e12. (source: lines 2, 37, 44, 51)
INFERENCE: `unstake` never calls `pending`, so principal is not locked by this defect. The impact is limited to `claim` reverting. (source: lines 47-52)
Fix: reset or reduce `debt` proportionally in `unstake`.

## Considered and dropped

INFERENCE: `unstake` re-entry is not a drain. Each re-entry passes the check on line 48, but the decrements on lines 51-52 run once per frame. Their sum must not exceed `staked[attacker]`, otherwise checked subtraction reverts that frame and its send with it. (source: lines 48-52, pragma line 2)
OBSERVATION: The overflow on `staked*accPerShare` raised in findings-math.md has no concrete bound in the source, so it is dropped. (source: line 37; findings-math.md UNKNOWN)
OBSERVATION: The contract has no loops, so there is no gas-iteration vector. (source: lines 1-61)

## Not checked

UNKNOWN: Whether the keeper is an EOA, a multisig or a timelock, and whether any off-chain control exists. (source: constructor lines 16-18 only record `msg.sender`)
UNKNOWN: Exact attacker gas behaviour and final balances in the re-entrancy scenarios, because nothing was compiled or run. (source: no attacker contract or execution trace supplied)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
