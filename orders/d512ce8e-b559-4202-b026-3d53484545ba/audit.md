# audit.md

## summary

I merged the four specialist notes (maths, permissions, economics, control) into a single ranked audit of TourPayroll, identifying 12 findings worst-first and stating what could not be resolved from the supplied source.

## findings

OBSERVATION: In `create`, `rate = msg.value / (stop - start)` uses integer division, so any remainder from the division is discarded and the corresponding dust stays locked in the contract and is never streamed. (source: TourPayroll.sol line 24)

OBSERVATION: In `earned`, the elapsed time `(end - s.start)` is multiplied by `s.ratePerSecond` with no overflow guard; Solidity 0.8.24 reverts on overflow, so a very large rate combined with a long duration can make `earned` revert instead of returning a value. (source: TourPayroll.sol lines 33-36)

OBSERVATION: In `cancel`, `refund = s.deposit - earned(id)` can underflow and revert whenever `earned(id)` exceeds `s.deposit`, which happens whenever rounding or timing makes earned greater than the deposit. (source: TourPayroll.sol line 49)

OBSERVATION: In `cancel`, `owed = earned(id) - s.withdrawn` can underflow and revert if `s.withdrawn` exceeds `earned(id)`, which is possible because `withdraw` does not re-check `cancelled` and `earned` is capped while withdrawals can occur before cancel. (source: TourPayroll.sol lines 47-48)

OBSERVATION: In `withdraw`, `s.withdrawn += amount` is executed after the external `s.recipient.call{value: amount}("")`; the state is not updated before the call, so a recipient contract that re-enters withdraw on ETH receive could observe a stale `s.withdrawn` and request more than `earned(id) - s.withdrawn`. (source: TourPayroll.sol lines 56-61)

OBSERVATION: In `cancel`, `payable(s.recipient).transfer(owed)` sends ETH to the recipient before `s.cancelled` is set to true on line 72; if the recipient is a contract whose receive/fallback reverts, the transfer reverts and the state change on line 72 never commits, leaving the stream not cancelled and the producer's refund on line 74 unexecuted. (source: TourPayroll.sol lines 72-74)

OBSERVATION: cancel does not check `s.cancelled` before proceeding; a stream can be cancelled a second time after the first cancellation. (source: TourPayroll.sol lines 68-71)

OBSERVATION: In `create`, `msg.value` is stored as `deposit` and `rate` is derived from it, but there is no check that `msg.value` is nonzero, so a zero-deposit stream can be created with `rate = 0`. (source: TourPayroll.sol lines 22-26)

OBSERVATION: In `cancel`, `s.cancelled = true` is set after the transfers; if either transfer reverts, the flag is never set and the stream remains in an inconsistent state. (source: TourPayroll.sol line 72)

OBSERVATION: In `changeRecipient`, there is no check that `next` is non-zero, so the recipient can be set to address(0), directing earned ETH to an address nobody can control. (source: TourPayroll.sol lines 85-89)

OBSERVATION: setProducer uses `tx.origin == producer` rather than `msg.sender == producer`; this does not enforce multi-sig or role separation and can be bypassed through intermediate contracts. (source: TourPayroll.sol lines 93-96)

UNKNOWN: Whether the contract's total ETH balance can fall below the sum of what every stream still owes cannot be determined from the arithmetic alone, because that requires tracking deposits, withdrawals, refunds, and transfers across all streams and the contract balance over time. (source: TourPayroll.sol lines 22-52; solvency requires state beyond a single arithmetic expression)
