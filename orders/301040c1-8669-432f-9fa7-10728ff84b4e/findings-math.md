# findings-math.md

# Math findings

## findings

OBSERVATION: In topUp(), accPerShare += (msg.value / totalStaked) * 1e12 performs integer division before multiplication, so any top-up where msg.value < totalStaked adds zero to accPerShare and the ETH is stranded with no reward credit. (source: BoilerFund.sol, topUp(), line 42)

OBSERVATION: In topUp(), when totalStaked == 0 the division branch is skipped entirely, so the keeper's ETH is received but never converted into accPerShare and remains stranded. (source: BoilerFund.sol, topUp(), line 41)

OBSERVATION: In pending(), staked[who] * accPerShare / 1e12 - debt[who] performs multiplication before division, which can overflow the uint256 product for large staked balances and high accPerShare values. (source: BoilerFund.sol, pending(), line 50)

OBSERVATION: In pending(), staked[who] * accPerShare / 1e12 - debt[who] can underflow when debt[who] exceeds the earned amount, reverting pending() and blocking claim() for that address. (source: BoilerFund.sol, pending(), line 50)

OBSERVATION: In claim(), debt[msg.sender] = staked[msg.sender] * accPerShare / 1e12 recomputes the same truncated expression as pending(), so repeated claim/unstake cycles lose the fractional remainder each time. (source: BoilerFund.sol, claim(), line 56)

OBSERVATION: In stake(), staked[msg.sender] += msg.value and totalStaked += msg.value use checked Solidity 0.8 arithmetic and will revert on overflow rather than wrap. (source: BoilerFund.sol, stake(), lines 33-34)

OBSERVATION: In unstake(), staked[msg.sender] -= amount and totalStaked -= amount use checked Solidity 0.8 arithmetic and will revert on underflow rather than wrap. (source: BoilerFund.sol, unstake(), lines 62-63)

INFERENCE: The division-before-multiplication in topUp() means small keeper top-ups relative to totalStaked add no reward credit, breaking pro-rata reward sharing for small deposits. (source: BoilerFund.sol, topUp(), line 42)

INFERENCE: Because stake() never updates debt[msg.sender] or settles pending rewards, a new staker can claim rewards attributable to earlier stakers' accrued accPerShare. (source: BoilerFund.sol, stake(), lines 33-35; pending(), line 50)

INFERENCE: Because unstake() never updates debt[msg.sender], debt can exceed earned rewards and pending() can underflow, reverting claim() and locking the staker out. (source: BoilerFund.sol, unstake(), lines 59-64; pending(), line 50)

INFERENCE: Solidity 0.8.24 built-in overflow/underflow checks prevent silent wrapping in stake() and unstake(); any overflow or underflow reverts the transaction instead. (source: BoilerFund.sol, stake() lines 33-34, unstake() lines 62-63; pragma line 2)

UNKNOWN: Whether the product staked[who] * accPerShare actually overflows for realistic balances cannot be established without concrete values for staked and accPerShare. (source: BoilerFund.sol, pending(), line 50; no input bounds supplied)

UNKNOWN: Whether debt[who] can exceed staked[who] * accPerShare / 1e12 in practice cannot be established without a trace of stake, topUp, claim and unstake calls. (source: BoilerFund.sol, pending(), line 50; unstake(), lines 59-64; no call sequence supplied)

UNKNOWN: The exact amount of ETH stranded by topUp() division truncation cannot be quantified without knowing totalStaked and msg.value at each top-up. (source: BoilerFund.sol, topUp(), line 42; no runtime values supplied)

## limits

OBSERVATION: This angle only covers arithmetic: rounding, precision, division by zero, and the way a number travels from an input to a balance. (source: step objective)

UNKNOWN: Reentrancy, keeper sweep powers, and liveness issues are not assessed from this angle and are left to the other specialists. (source: step objective lanes 3, 4, 5)

UNKNOWN: No compiler version beyond pragma solidity 0.8.24 was verified; the actual compiler behavior for checked arithmetic is inferred from the pragma, not from a compilation. (source: BoilerFund.sol, line 2)
