# Math Findings

## Findings

OBSERVATION: `depositQuota()` converts input ETH to units as `uint256 u = totalUnits == 0 ? msg.value : (msg.value * totalUnits) / totalDeposits;`, then updates `unitsOf[msg.sender] += u; totalUnits += u; totalDeposits += msg.value;` (source: HeliumQuotaPool.sol lines 17-23).
INFERENCE: The deposit path maps `msg.value` into stored unit balance and pool totals by an integer ratio; when `totalUnits == 0` the ratio is 1:1, otherwise it depends on `totalUnits/totalDeposits` (source: HeliumQuotaPool.sol lines 17-23).

OBSERVATION: `withdrawQuota()` converts units back to ETH as `uint256 ethOut = (u * totalDeposits) / totalUnits;`, then updates `unitsOf[msg.sender] -= u; totalUnits -= u; totalDeposits -= ethOut;` before sending ETH (source: HeliumQuotaPool.sol lines 31-38).
INFERENCE: The withdrawal path maps stored units back to ETH using the current pool ratio, so the number that travels from input to balance is mediated by both totals at deposit and withdrawal time (source: HeliumQuotaPool.sol lines 17-23 and 31-38).

OBSERVATION: `depositQuota()` divides by `totalDeposits` when `totalUnits != 0`, and `deductLeakage()` performs `totalDeposits -= weiLoss;` without changing `totalUnits` (source: HeliumQuotaPool.sol lines 19 and 47-53).
INFERENCE: If `totalUnits != 0` while `totalDeposits` becomes 0, a subsequent `depositQuota()` call takes the division branch and will revert due to division by zero, blocking that deposit path until state changes (source: HeliumQuotaPool.sol lines 19 and 47-53).

OBSERVATION: `receive()` executes `totalDeposits += msg.value;` with no unit minting (source: HeliumQuotaPool.sol lines 55-57).
INFERENCE: A direct ETH transfer changes `totalDeposits` without changing `totalUnits`, which changes the conversion ratio used by later deposit and withdrawal integer math (source: HeliumQuotaPool.sol lines 19, 34, and 55-57).

OBSERVATION: Both `depositQuota()` and `withdrawQuota()` use integer division (`/`) for unit/ETH conversion (source: HeliumQuotaPool.sol lines 19 and 34).
INFERENCE: Fractional results are truncated; a deposit can mint `u == 0` when `msg.value * totalUnits < totalDeposits`, and a withdrawal can return a floored `ethOut`, leaving small residual value in pool accounting relative to burned units (source: HeliumQuotaPool.sol lines 19-23 and 34-38).

OBSERVATION: The contract uses Solidity `^0.8.24`, and arithmetic operations include `msg.value * totalUnits`, `(msg.value * totalUnits) / totalDeposits`, `unitsOf[...] += u`, `totalUnits += u`, `totalDeposits += msg.value`, `u * totalDeposits`, subtractions in withdrawal/leakage, and `noticeEnds` addition (source: HeliumQuotaPool.sol lines 2, 19-23, 28, 31-38, and 47-53).
INFERENCE: Under Solidity 0.8.24 these operations use checked arithmetic unless explicitly `unchecked`; absence of a manual overflow guard does not imply wrapping, and an overflow/underflow would revert the transaction (source: HeliumQuotaPool.sol lines 2, 19-23, 28, 31-38, and 47-53).

OBSERVATION: `withdrawQuota()` computes `ethOut` before mutating balances, then performs `unitsOf[msg.sender] -= u; totalUnits -= u; totalDeposits -= ethOut;` and only then makes the external ETH call (source: HeliumQuotaPool.sol lines 31-38).
INFERENCE: From the math/state-ordering perspective, unit and pool-total accounting is reduced before transfer; this note does not evaluate reentrancy exploitability beyond that observed ordering (source: HeliumQuotaPool.sol lines 31-38).

## Limits

UNKNOWN: Whether the `totalUnits != 0 && totalDeposits == 0` division-by-zero state is reachable through real officer/attacker sequences was not modeled beyond the visible arithmetic paths (source: HeliumQuotaPool.sol lines 19, 47-53, and 55-57; supplied source only).
UNKNOWN: Whether any rounding/truncation sequence yields extractable value beyond caller-owned deposits cannot be established from source alone (source: HeliumQuotaPool.sol lines 17-23, 31-38, and 55-57; no reviewed runtime proof provided).
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
