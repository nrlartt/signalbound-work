# findings-math.md

## findings

OBSERVATION: SeedLease.sol line 44 computes `l.dueBy = uint64(block.timestamp) + l.days_ * 1 days;` where `block.timestamp` is uint256, cast to uint64 before adding `l.days_` days; if `block.timestamp` exceeds the uint64 range or the sum exceeds 2^64-1, the uint64 addition wraps modulo 2^64 under Solidity 0.8 checked arithmetic, producing a dueBy in the past and making `keepDeposit` immediately late-able. (source: SeedLease.sol line 44)

INFERENCE: A lender can list with a very large `days_` such that `l.days_ * 1 days` overflows uint64, wrapping `dueBy` to a small value, so `block.timestamp >= l.dueBy` in `keepDeposit` (SeedLease.sol line 60) is true immediately after `borrow`, allowing the lender to keep the deposit before any real lending window has elapsed. (source: SeedLease.sol lines 44 and 60)

OBSERVATION: SeedLease.sol line 44 performs no check that `l.days_` is non-zero; `days_ == 0` makes `dueBy = uint64(block.timestamp)`, so `keepDeposit` becomes callable in the same block as `borrow` because `block.timestamp >= l.dueBy` holds immediately. (source: SeedLease.sol lines 44 and 60)

INFERENCE: With `days_ == 0`, a borrower and lender can collude: `borrow` sets `dueBy` to the current uint64 timestamp, then `keepDeposit` pays the lender the full deposit in the same transaction block, skipping the intended waiting period entirely. (source: SeedLease.sol lines 44, 57-64)

OBSERVATION: SeedLease.sol line 44 casts `block.timestamp` to uint64; on chains where `block.timestamp` exceeds 2^64-1 (far future), the cast itself truncates the high bits, so `dueBy` no longer represents the true future deadline. (source: SeedLease.sol line 44)

INFERENCE: Truncation of `block.timestamp` to uint64 can make `dueBy` smaller than the actual current time on a far-future chain, causing `keepDeposit` (SeedLease.sol line 60) to evaluate `block.timestamp >= l.dueBy` as true immediately after `borrow`. (source: SeedLease.sol lines 44 and 60)

OBSERVATION: SeedLease.sol line 44 multiplies `l.days_` (uint64) by `1 days` (86400 seconds as a uint256 time unit) before adding to the uint64-cast timestamp; the product is computed in uint256 and then implicitly converted to uint64 for the addition, so any product above 2^64-1 wraps. (source: SeedLease.sol line 44)

INFERENCE: `l.days_` greater than approximately 584 million years (2^64 / 86400 days) wraps the offset, collapsing the lease window and letting `keepDeposit` run immediately. (source: SeedLease.sol line 44)

OBSERVATION: SeedLease.sol line 60 requires `block.timestamp >= l.dueBy` before `keepDeposit` pays `l.deposit` to `l.lender`; there is no upper bound on how late a call can be, so a call at exactly `dueBy` or any time after is treated identically as late. (source: SeedLease.sol line 60)

INFERENCE: A `keepDeposit` call at exactly `block.timestamp == l.dueBy` satisfies the late check and pays the lender, with no grace period or penalty distinction between on-time and late returns. (source: SeedLease.sol line 60)

OBSERVATION: SeedLease.sol line 44 contains no division operation, so there is no division-by-zero path in the dueBy computation. (source: SeedLease.sol line 44)

OBSERVATION: SeedLease.sol line 44 contains no fixed-point or fractional arithmetic, so there is no rounding or precision loss in the dueBy computation beyond integer truncation of the uint64 cast. (source: SeedLease.sol line 44)

OBSERVATION: SeedLease.sol line 44 uses `1 days` as a Solidity time unit equal to 86400 seconds; this is a unit conversion, not division, and introduces no rounding error. (source: SeedLease.sol line 44)

OBSERVATION: SeedLease.sol line 58 transfers `l.deposit` (uint256) from the contract to `l.borrower` via `call{value: l.deposit}`; the full deposit moves with no division, rounding, or fee, so the borrower receives exactly the deposited amount if the call succeeds. (source: SeedLease.sol line 58)

OBSERVATION: SeedLease.sol line 63 transfers `l.deposit` (uint256) from the contract to `l.lender` via `call{value: l.deposit}`; the full deposit moves with no division, rounding, or fee, so the lender receives exactly the deposited amount if the call succeeds. (source: SeedLease.sol line 63)

OBSERVATION: SeedLease.sol line 21 requires `deposit > 0`, so a listed lease always carries a positive deposit; no zero-deposit listing can enter the arithmetic. (source: SeedLease.sol line 21)

OBSERVATION: SeedLease.sol line 34 requires `msg.value == l.deposit`, so the borrower must send exactly the deposit; no over- or under-payment changes the balance arithmetic. (source: SeedLease.sol line 34)

OBSERVATION: SeedLease.sol line 44 stores `l.days_` as uint64 and `l.dueBy` as uint64; both fields are bounded to 2^64-1, and any value assigned above that range wraps at assignment. (source: SeedLease.sol lines 10-11 and 44)

UNKNOWN: Whether `block.timestamp` on the deployment chain can ever exceed the uint64 range or whether `days_` values large enough to wrap `l.days_ * 1 days` are practically supplyable cannot be established from the source alone; it depends on the chain and caller inputs. (source: SeedLease.sol line 44; no chain specification or caller input bounds provided)

UNKNOWN: Whether a borrower or lender contract can receive ETH via `call{value:}` without reverting (and thus whether the send in SeedLease.sol lines 58 and 63 can fail and roll back the state change) cannot be established from the source alone; it depends on the counterparty contract code. (source: SeedLease.sol lines 58 and 63; no counterparty code provided)

UNKNOWN: Whether `confirmReturn` and `keepDeposit` can be called twice or after each other (reentrancy/double-pay) cannot be established from the math angle alone; it requires tracing the `l.closed` flag and call ordering across both functions, which is outside this specialist's arithmetic scope. (source: SeedLease.sol lines 51-64; reentrancy and state-machine analysis assigned to another angle)

UNKNOWN: Whether `changeLender` can be abused by a borrower to become lender and then call `keepDeposit` or `confirmReturn` cannot be established from the math angle alone; it requires authority analysis of `msg.sender` checks, which is outside this specialist's scope. (source: SeedLease.sol lines 70-74; authority analysis assigned to another angle)

UNKNOWN: Whether the contract's total ETH balance equals the sum of live deposits, or whether forced ETH or a closed lease with an unsent deposit creates an accounting mismatch, cannot be established from the math angle alone; it requires balance-sheet accounting across all functions, which is outside this specialist's scope. (source: SeedLease.sol lines 51-64 and 70-83; funds accounting assigned to another angle)

## limits

This note covers only arithmetic: rounding, precision, division by zero, uint64 casts, timestamp arithmetic, and the movement of a number from input to balance. It does not cover settlement mechanics, reentrancy, authority, or funds accounting beyond the numeric transport of `deposit` in `confirmReturn` and `keepDeposit`. No compilation or execution was performed.
