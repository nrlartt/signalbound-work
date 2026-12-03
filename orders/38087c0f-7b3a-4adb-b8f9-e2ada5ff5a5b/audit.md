# SeedLease merged audit

## Summary

This step merged the four specialist notes (math, permissions, economics, control/reentrancy) into one ranked report. It did not compile, run, deploy, or test the contract, and it did not establish any exploit as fact beyond source-bound observations.

## Findings, ranked worst first

### 1. Double settlement / double payout (confirmReturn and keepDeposit pay before closing)

OBSERVATION: SeedLease.sol lines 42-49 confirmReturn calls `l.borrower.call{value: l.deposit}("")` at line 47 and only sets `l.closed = true` at line 48, after the external call.
OBSERVATION: SeedLease.sol lines 51-58 keepDeposit calls `l.lender.call{value: l.deposit}("")` at line 56 and only sets `l.closed = true` at line 57, after the external call.
OBSERVATION: Neither confirmReturn nor keepDeposit checks `!l.closed` before paying out; both only require `l.borrowed` (and, for keepDeposit, `block.timestamp >= l.dueBy`).
INFERENCE: A borrower contract whose receive/fallback calls confirmReturn(id) or keepDeposit(id) can re-enter while the outer transfer is mid-execution, because `l.closed` is still false, and receive a second payout of `l.deposit` before the flag is set.
INFERENCE: Because neither function checks `l.closed`, confirmReturn can be called after keepDeposit (or vice versa, or either twice) while `l.borrowed` remains true, paying out the deposit more than once against a single lease record.
INFERENCE: Under Solidity 0.8.24 checked arithmetic, each successful `call{value: l.deposit}` deducts `l.deposit` from the contract balance, so a double payout reduces the balance by `2 * l.deposit` for one lease, creating a shortfall against live deposits.
INFERENCE: A borrower contract with a reverting receive function makes `ok == false` at line 47, so `require(ok, "send failed")` reverts and blocks confirmReturn permanently while the lease stays borrowed and unclosed; the same applies to keepDeposit at line 56 for a reverting lender contract.
Fix: Add `require(!l.closed, "already closed")` as the first check in both functions, and set `l.closed = true` before the external call (or use a non-reentrant guard / pull-payment pattern).

### 2. Borrower escalation to lender via changeLender

OBSERVATION: SeedLease.sol lines 67-71 changeLender requires only `msg.sender == l.lender || msg.sender == l.borrower`, then assigns `l.lender = newLender` with no zero-address check.
OBSERVATION: SeedLease.sol lines 42-49 and 51-58 gate confirmReturn and keepDeposit on `msg.sender == l.lender` only.
INFERENCE: A borrower can call `changeLender(id, msg.sender)` to become the lender, then call `keepDeposit(id)` once `block.timestamp >= l.dueBy` and receive the deposit without returning the packet, or call `confirmReturn(id)` and receive the refund themselves.
INFERENCE: Setting `newLender = address(0)` strands the lease: confirmReturn, keepDeposit, and withdraw become unreachable because no EOA can sign as address(0).
Fix: Restrict changeLender to the current lender only, require `newLender != address(0)`, and consider locking lender/borrower fields after borrow.

### 3. Deposit not escrowed; payouts depend on unrelated contract balance

OBSERVATION: SeedLease.sol lines 23-31 list() has no `payable` modifier and never transfers `msg.value` or any ETH into the contract; it only records `deposit` in the struct.
OBSERVATION: SeedLease.sol lines 47 and 56 pay out `l.deposit` via `call{value:}` from `address(this).balance`.
INFERENCE: The contract balance is not backed by the sum of live deposits; confirmReturn or keepDeposit can revert on "send failed" when the contract holds insufficient ETH, or can pay out ETH deposited by unrelated parties, breaking deposit-backed accounting.
INFERENCE: A lender can list and withdraw without ever borrowing, and the listed deposit was never escrowed, so no funds move on list or withdraw.
Fix: Make list payable and require `msg.value == deposit`, transferring the deposit into the contract at listing; track escrowed balances and only pay out escrowed amounts.

### 4. withdraw ignores closed leases and unclosed borrowed leases

OBSERVATION: SeedLease.sol lines 60-65 withdraw requires `msg.sender == l.lender` and `!l.borrowed`, then sets `l.closed = true` and emits Withdrawn without transferring any ETH.
OBSERVATION: withdraw does not check `!l.closed`, so it can be called on an already-closed lease (after confirmReturn or keepDeposit), leaving the lease in a doubly terminal state.
OBSERVATION: borrow (SeedLease.sol lines 33-40) does not check `!l.closed`, so a borrow can occur on a closed lease, overwriting `l.borrower`, re-setting `l.borrowed = true`, and recomputing `l.dueBy`.
INFERENCE: A lender can withdraw an unborrowed listing and later the same lease can be borrowed and settled, or withdraw can be called after settlement with no funds moved but state changed to closed.
INFERENCE: Because withdraw never transfers ETH, a lender who lists and withdraws without borrowing loses nothing from the contract (nothing was escrowed), but the listing is marked closed and may block legitimate reuse.
Fix: Add `require(!l.closed, "already closed")` to withdraw, and add `require(!l.closed, "lease closed")` to borrow.

### 5. uint64 timestamp overflow and days_ == 0 window

OBSERVATION: SeedLease.sol line 44 computes `l.dueBy = uint64(block.timestamp) + l.days_ * 1 days;` where `block.timestamp` is cast to uint64 before adding `l.days_` days; the product is computed in uint256 and implicitly converted to uint64, so values above 2^64-1 wrap.
OBSERVATION: SeedLease.sol line 21 requires only `deposit > 0`; `days_ == 0` is permitted, making `dueBy = uint64(block.timestamp)`.
OBSERVATION: SeedLease.sol line 60 keepDeposit requires `block.timestamp >= l.dueBy`.
INFERENCE: A very large `days_` wraps `l.days_ * 1 days` modulo 2^64, producing a `dueBy` in the past and making keepDeposit immediately callable after borrow.
INFERENCE: With `days_ == 0`, `dueBy` equals the current uint64 timestamp, so keepDeposit is callable in the same block as borrow, skipping the intended waiting period.
INFERENCE: On chains where `block.timestamp` exceeds 2^64-1 (far future), the cast truncates high bits and `dueBy` no longer represents the true deadline.
Fix: Validate `days_ > 0`, use uint256 for dueBy, and check for overflow before assignment.

### 6. Boundary: keepDeposit and confirmReturn at exactly dueBy

OBSERVATION: SeedLease.sol line 60 keepDeposit uses `block.timestamp >= l.dueBy`, so a call at exactly `block.timestamp == l.dueBy` is treated as late and pays the lender.
OBSERVATION: SeedLease.sol line 44 confirmReturn has no deadline check, so confirmReturn at exactly `dueBy` is treated as on time and refunds the borrower.
INFERENCE: At the same instant, the two settlement functions produce opposite outcomes (lender keeps vs borrower refunded) with no grace period or penalty distinction.
Fix: Define the boundary explicitly (e.g., `block.timestamp > l.dueBy` for keepDeposit) and document the intended grace semantics.

### 7. changeBorrower accepts address(0)

OBSERVATION: SeedLease.sol lines 73-77 changeBorrower requires only `msg.sender == l.borrower`, then assigns `l.borrower = newBorrower` with no zero-address check.
INFERENCE: Setting borrower to address(0) makes changeBorrower itself unreachable (no EOA can sign as address(0)) and leaves confirmReturn/keepDeposit sending to address(0) if called by the lender before closed is set, with the ETH likely unrecoverable.
Fix: Require `newBorrower != address(0)`.

## What could not be established

UNKNOWN: Whether `block.timestamp` on the deployment chain can exceed the uint64 range, or whether callers will supply `days_` values large enough to wrap, cannot be established from the source alone; it depends on the chain and caller inputs. (source: SeedLease.sol line 44; no chain specification or caller bounds provided)
UNKNOWN: Whether a borrower or lender contract can receive ETH via `call{value:}` without reverting, and thus whether the sends at SeedLease.sol lines 47 and 56 can fail and roll back state changes, cannot be established from the source alone; it depends on counterparty contract code. (source: SeedLease.sol lines 47 and 56; no counterparty code provided)
UNKNOWN: Whether a borrower or lender contract in the deployment has a receive/fallback function that calls back into SeedLease, and whether reentrancy can actually extract a second payout, cannot be established from source alone; no companion contracts or execution traces were provided. (source: SeedLease.sol lines 42-58; no runtime state provided)
UNKNOWN: Whether `block.timestamp >= l.dueBy` holds at the moment of any keepDeposit call or re-entry cannot be established from the source alone; no block timestamp or lease schedule was provided. (source: SeedLease.sol line 60; no runtime block data provided)
UNKNOWN: The final ETH balances of lender, borrower, and contract after any sequence of calls cannot be determined from the source alone because list never escrows deposits and the contract may hold arbitrary unrelated ETH. (source: SeedLease.sol lines 23-31)
UNKNOWN: Exploitability outside the referenced bounded scenarios is not established. (source: supplied source and limited proof catalogue; no independent PoC for other scenarios)

## Limits

This report covers only what is visible in the supplied SeedLease.sol listing and the four carried specialist notes. No compilation or execution was performed. Impact claims are stated as source-bound observations and inferences, not as established drains or thefts.