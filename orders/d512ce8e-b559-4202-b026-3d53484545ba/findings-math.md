# findings-math.md

# TourPayroll arithmetic audit

## findings

OBSERVATION: In `create`, `rate = msg.value / (stop - start)` uses integer division, so any remainder from the division is discarded and the corresponding dust stays locked in the contract and is never streamed. (source: TourPayroll.sol line 24)

INFERENCE: Because `rate` is rounded down, `earned` can never reach `deposit` even after `block.timestamp` reaches `stop`; the stream pays out at most `rate * (stop - start)`, which is less than or equal to `deposit`, leaving at least `deposit % (stop - start)` wei permanently locked. (source: TourPayroll.sol lines 24, 33-36)

OBSERVATION: In `earned`, the elapsed time `(end - s.start)` is multiplied by `s.ratePerSecond` with no overflow guard; Solidity 0.8.24 reverts on overflow, so a very large rate combined with a long duration can make `earned` revert instead of returning a value. (source: TourPayroll.sol lines 33-36)

INFERENCE: A `withdraw` call that reads `earned(id)` through `require(amount <= earned(id) - s.withdrawn, "too much")` can revert on overflow inside `earned`, blocking the recipient from withdrawing even when the arithmetic would otherwise be valid. (source: TourPayroll.sol lines 42-44, 33-36)

OBSERVATION: In `cancel`, `refund = s.deposit - earned(id)` can underflow and revert whenever `earned(id)` exceeds `s.deposit`, which happens whenever rounding or timing makes earned greater than the deposit. (source: TourPayroll.sol line 49)

INFERENCE: Because `cancel` computes `refund` before any state change and reverts on underflow, a stream whose earned amount exceeds its deposit cannot be cancelled by either party, stranding the deposit and any owed amount. (source: TourPayroll.sol lines 47-52)

OBSERVATION: In `earned`, when `block.timestamp > s.stop`, `end` is set to `s.stop`, so earned is capped at `rate * (stop - start)` and does not grow after the stop time. (source: TourPayroll.sol lines 34-35)

INFERENCE: The cap means `earned(id) - s.withdrawn` in `withdraw` stops increasing after `stop`, so a recipient cannot claim more than the capped earned amount even if the contract still holds the full deposit. (source: TourPayroll.sol lines 34-35, 42-44)

OBSERVATION: In `cancel`, `owed = earned(id) - s.withdrawn` can underflow and revert if `s.withdrawn` exceeds `earned(id)`, which is possible because `withdraw` does not re-check `cancelled` and `earned` is capped while withdrawals can occur before cancel. (source: TourPayroll.sol lines 47-48)

INFERENCE: A stream that has been withdrawn past its capped earned amount cannot be cancelled because `owed` underflows, blocking both the refund and the cancellation. (source: TourPayroll.sol lines 47-48, 34-35)

OBSERVATION: In `create`, `msg.value` is stored as `deposit` and `rate` is derived from it, but there is no check that `msg.value` is nonzero, so a zero-deposit stream can be created with `rate = 0`. (source: TourPayroll.sol lines 22-26)

INFERENCE: A zero-deposit stream yields `earned = 0` forever, so `withdraw` can never pay anything and `cancel` refunds `0 - 0 = 0`, making the stream a no-op that still consumes a slot in the `streams` array. (source: TourPayroll.sol lines 22-26, 33-36, 47-50)

OBSERVATION: In `create`, `stop - start` is computed after `require(stop > start)`, so the denominator is always at least 1 and division by zero cannot occur in the rate calculation. (source: TourPayroll.sol lines 23-24)

INFERENCE: No division-by-zero exists in the arithmetic path from deposit input to rate to earned, because the denominator is guarded by the `stop > start` require. (source: TourPayroll.sol lines 23-24)

## limits

UNKNOWN: Whether the contract's total ETH balance can fall below the sum of all streams' remaining obligations cannot be determined from the arithmetic alone, because that requires tracking deposits, withdrawals, refunds, and transfers across all streams and the contract balance over time. (source: TourPayroll.sol lines 22-52; solvency requires state beyond a single arithmetic expression)

UNKNOWN: The exact amount of dust left locked per stream cannot be stated numerically without concrete values for `msg.value`, `start`, and `stop`, because the remainder `deposit % (stop - start)` depends on those inputs. (source: TourPayroll.sol line 24)

UNKNOWN: Whether an overflow in `earned` is reachable in practice cannot be established without knowing the bounds on `ratePerSecond` and `stop - start` that callers are expected to use. (source: TourPayroll.sol lines 33-36)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## summary

I reviewed the TourPayroll source for arithmetic issues: rounding of the rate in `create`, the multiplication in `earned`, subtractions in `withdraw` and `cancel`, and the division-by-zero guard. I did not perform the merged panel report or the other three specialist angles (reentrancy/ordering, cancel state, authority, solvency), which are outside this maths angle.
