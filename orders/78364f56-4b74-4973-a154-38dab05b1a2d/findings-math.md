# Math findings

## findings

OBSERVATION: `settleAll()` computes `owed[g] += (totalTips / totalShifts) * shifts[g];`. (source: supplied Solidity source, line 36)
INFERENCE: When `totalShifts` is zero, the division on line 36 triggers Solidity 0.8 checked-division revert behavior rather than producing a value. (source: supplied Solidity source, line 36; Solidity 0.8 checked arithmetic)
OBSERVATION: The expression `(totalTips / totalShifts) * shifts[g]` performs integer division before multiplication by `shifts[g]`. (source: supplied Solidity source, line 36)
INFERENCE: Integer division truncates the per-shift quotient before multiplication, so any remainder wei from `totalTips / totalShifts` is not assigned in that settlement pass. (source: supplied Solidity source, line 36)
OBSERVATION: `tip()` computes `uint256 fee = (msg.value * feePercent) / 100;`. (source: supplied Solidity source, line 28)
INFERENCE: The fee computation uses integer division and truncates toward zero, so small values can yield `fee == 0` when `feePercent < 100`. (source: supplied Solidity source, line 28)
OBSERVATION: `tip()` then executes `totalTips += msg.value - fee;`. (source: supplied Solidity source, line 30)
OBSERVATION: `setFee(uint256 pct)` assigns `feePercent = pct;` with no upper-bound check in the supplied source. (source: supplied Solidity source, lines 22-25)
INFERENCE: If `feePercent` is greater than 100, `fee` can be greater than `msg.value`, and `msg.value - fee` would revert under Solidity 0.8 checked arithmetic rather than wrap. (source: supplied Solidity source, lines 22-25, 28, and 30; Solidity 0.8 checked arithmetic)
OBSERVATION: `settleAll()` sets `shifts[g] = 0` inside the loop, sets `totalShifts = 0` after the loop, and does not assign `totalTips = 0`. (source: supplied Solidity source, lines 33-40)
INFERENCE: Because `totalTips` is not reset, a subsequent settlement that uses newly logged nonzero `totalShifts` would compute shares using the then-current `totalTips` value on line 36. (source: supplied Solidity source, lines 30, 33-40)
OBSERVATION: `cashOut()` reads `uint256 amt = owed[msg.sender];`, sends `amt`, and then sets `owed[msg.sender] = 0` with no multiplication or division arithmetic. (source: supplied Solidity source, lines 42-48)
INFERENCE: `cashOut()` contains no rounding or division-by-zero arithmetic path in the supplied source. (source: supplied Solidity source, lines 42-48)

## limits

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)
UNKNOWN: Whether any caller can set `feePercent` above 100 in practice is outside the math angle and was not checked. (source: supplied Solidity source, lines 22-25; permissions angle owns authorization)
UNKNOWN: Whether accumulated `owed` values can exceed contract-held funds is outside the math angle and was not checked. (source: supplied Solidity source, lines 27-48; economics angle owns solvency)
UNKNOWN: Whether reentrancy, external-call ordering, or the unbounded loop changes runtime outcomes is outside the math angle and was not checked. (source: supplied Solidity source, lines 33-48; control-flow angle owns execution ordering)
UNKNOWN: No reviewed runtime proof matches the supplied source, so no source-bound runtime proof record could be cited for any math path. (source: supplied source and limited proof catalogue)
