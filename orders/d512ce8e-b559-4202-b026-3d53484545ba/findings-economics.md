# findings-economics.md

# TourPayroll economics specialist note

## findings

OBSERVATION: In `create`, `rate = msg.value / (stop - start)` uses integer division, so the rate is rounded down and the deposit is never fully streamed; dust equal to `msg.value % (stop - start)` remains locked in the contract for the life of the stream. (source: TourPayroll.sol, lines 39-40)

OBSERVATION: In `cancel`, `refund = s.deposit - earned(id)` refunds only the unstreamed portion of the deposit, leaving the same integer-division dust locked and never returned to either party. (source: TourPayroll.sol, lines 70-71)

OBSERVATION: In `earned`, the earned amount is capped at `s.stop` via `end = block.timestamp < s.stop ? block.timestamp : s.stop`, so after `stop` no further ETH is earned. (source: TourPayroll.sol, lines 46-48)

OBSERVATION: In `cancel`, `owed = earned(id) - s.withdrawn` is paid to the recipient and `refund = s.deposit - earned(id)` is paid to the producer, so the total paid out is `s.deposit` minus any dust from integer division; no ETH is created or destroyed by the cancel split itself. (source: TourPayroll.sol, lines 66-71)

OBSERVATION: In `withdraw`, `require(amount <= earned(id) - s.withdrawn, "too much")` caps each payout at earned-but-not-yet-withdrawn, so a user cannot withdraw more than their stream has earned at the time of the call. (source: TourPayroll.sol, lines 56-57)

INFERENCE: Because `rate` is rounded down, a user who funds a stream loses the dust `msg.value % (stop - start)` permanently; it is never streamed, never withdrawable, and never refunded on cancel. (source: TourPayroll.sol, lines 39-40 and 70-71)

INFERENCE: If `cancel` is called after `stop`, `earned(id)` equals the full streamed amount and `refund = s.deposit - earned(id)` equals only the dust, so the producer receives back only the dust while the recipient keeps all earned ETH; the economic split is consistent with the contract's own accounting but the dust remains locked. (source: TourPayroll.sol, lines 46-48, 66-71)

INFERENCE: A user who calls `withdraw` with `amount = earned(id) - s.withdrawn` receives exactly what they have earned and loses nothing beyond the pre-existing dust; there is no over-payment relative to earned. (source: TourPayroll.sol, lines 46-48, 56-57)

UNKNOWN: Whether the contract's total ETH balance can fall below the sum of what every active stream still owes cannot be determined from this angle, because no function tracks aggregate solvency and no invariant across streams is visible in the supplied source. (source: TourPayroll.sol, all functions; no aggregate balance check exists)

UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## limits

This note covers only the money angle: who can take what, when, and what a user loses when the logic is wrong. It does not cover reentrancy, ordering, cancel-state, authority, or cross-stream solvency traces, which belong to other specialists.
