# PeljesacSaltBondPool Audit

## Findings (worst first)

### 1. Unguarded `setWarden` allows role seizure (Critical)
OBSERVATION: `setWarden` at lines 17-19 assigns `warden = nextWarden` with no access-control check. (source: PeljesacSaltBondPool.sol, lines 17-19)
OBSERVATION: `warden` is set in the constructor and is the only privileged role; `freezeSaltern` is the only function checking it. (source: PeljesacSaltBondPool.sol, lines 5, 12-14, 45-48)
INFERENCE: Any caller can overwrite `warden` and then satisfy the `freezeSaltern` gate, expanding administrative control beyond the intended deployer. (source: PeljesacSaltBondPool.sol, lines 17-19, 45-48)
UNKNOWN: Whether an external proxy or deployment layer restricts `setWarden` could not be established. (source: supplied contract only; no deployment context)

### 2. First-depositor share inflation via pre-existing ETH (High)
OBSERVATION: `mintBonds` computes `balBefore = address(this).balance - msg.value` and mints `msg.value` when `totalBonds == 0`, otherwise `(msg.value * totalBonds) / balBefore`. (source: PeljesacSaltBondPool.sol, lines 24-27)
OBSERVATION: When `totalBonds == 0`, pre-existing contract ETH is not represented in the minted amount. (source: PeljesacSaltBondPool.sol, lines 24-25)
INFERENCE: A donation or pre-funded balance can distort later share pricing, but realized first-depositor loss is an unverified hypothesis. (source: PeljesacSaltBondPool.sol, lines 24-27)
UNKNOWN: Whether a donation/first-depositor outcome is feasible against this exact code path is not established. (source: supplied source and limited proof catalogue; no independent PoC)

### 3. `redeemBonds` uses full balance and ignores `pendingFees` (High)
OBSERVATION: `redeemBonds` computes `payout = (amt * address(this).balance) / totalBonds` and transfers it. (source: PeljesacSaltBondPool.sol, lines 37-41)
OBSERVATION: `pendingFees` is declared but never read or written in the supplied contract. (source: PeljesacSaltBondPool.sol, lines 7, 33-42)
INFERENCE: Any ETH intended as fees is included in redemption payouts, but the intended fee design is unspecified. (source: PeljesacSaltBondPool.sol, lines 7, 37-41)
UNKNOWN: Whether `pendingFees` is managed outside the supplied source could not be established. (source: supplied contract only; no external contracts)

### 4. Irreversible `freezeSaltern` with no unpause (High)
OBSERVATION: `freezeSaltern` sets `paused = true` and there is no function setting `paused = false`. (source: PeljesacSaltBondPool.sol, lines 45-48)
OBSERVATION: `mintBonds` and `redeemBonds` both require `!paused`. (source: PeljesacSaltBondPool.sol, lines 23, 34)
INFERENCE: A warden action can permanently block deposits and redemptions, creating a liveness deadlock. (source: PeljesacSaltBondPool.sol, lines 23, 34, 45-48)
UNKNOWN: Whether an external governance or upgrade path can unpause could not be established. (source: supplied contract only; no deployment context)

### 5. `unlockAt` overwrite and `uint64` lock arithmetic (Medium)
OBSERVATION: `mintBonds` sets `unlockAt[msg.sender] = uint64(block.timestamp) + lockSeconds` on every deposit. (source: PeljesacSaltBondPool.sol, lines 22, 29)
OBSERVATION: `redeemBonds` requires `block.timestamp >= unlockAt[msg.sender]`. (source: PeljesacSaltBondPool.sol, lines 34-36)
INFERENCE: A later deposit by the same address can delay redemption, and extreme `lockSeconds` may revert under checked 0.8 arithmetic. (source: PeljesacSaltBondPool.sol, lines 22, 29, 34-36)
UNKNOWN: Whether extreme inputs are reachable in deployment could not be established. (source: supplied source only; no parameters or runtime)

### 6. Division-by-zero and rounding edges (Medium/Low)
OBSERVATION: `redeemBonds` divides by `totalBonds` without an explicit zero guard; `mintBonds` divides by `balBefore` only in the non-zero branch. (source: PeljesacSaltBondPool.sol, lines 25, 37)
OBSERVATION: Both paths use Solidity integer division under `^0.8.24` checked arithmetic. (source: PeljesacSaltBondPool.sol, lines 2, 25, 37)
INFERENCE: Zero divisors revert rather than produce invalid values; rounding can leave dust or skew payouts. (source: PeljesacSaltBondPool.sol, lines 2, 25, 37)
UNKNOWN: Whether any state path reaches a zero divisor or quantifies rounding loss could not be established. (source: supplied source only; no tests or traces)

## What could not be checked
OBSERVATION: This audit was produced from the supplied source and four specialist notes only; no compilation, execution, deployment, fuzzing, or runtime proof was performed. (source: supplied brief and PeljesacSaltBondPool.sol, lines 1-49)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
